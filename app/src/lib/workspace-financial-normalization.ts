type WorkspaceRecord = Record<string, unknown>;

const records = (value: unknown): WorkspaceRecord[] =>
  Array.isArray(value)
    ? value.filter((item): item is WorkspaceRecord => Boolean(item) && typeof item === "object" && !Array.isArray(item))
    : [];

const has = (record: WorkspaceRecord, key: string) =>
  Object.prototype.hasOwnProperty.call(record, key);

function upsertById(items: WorkspaceRecord[], key: string, id: unknown, value: WorkspaceRecord) {
  const index = items.findIndex((item) => item[key] === id);
  if (index < 0) items.push(value);
  else items[index] = { ...items[index], ...value };
}

/**
 * Idempotently move financial fields out of Delivery records.
 * Legacy values are copied exactly; no rounding or recalculation occurs.
 * Existing normalized records are retained when a projected client omits
 * fields it was not allowed to read.
 */
export function normalizeWorkspaceFinancials(input: Record<string, unknown>): Record<string, unknown> {
  const projects = records(input.projects);
  const scopeChanges = records(input.scopeChanges);
  const timeEntries = records(input.timeEntries);
  const projectFinancials = records(input.projectFinancials).map((item) => ({ ...item }));
  const scopeChangeFinancials = records(input.scopeChangeFinancials).map((item) => ({ ...item }));
  const timeEntryCosts = records(input.timeEntryCosts).map((item) => ({ ...item }));

  const normalizedProjects = projects.map((project) => {
    const projectId = project.id;
    if (has(project, "value") || has(project, "paid") || has(project, "paymentDue")) {
      upsertById(projectFinancials, "id", projectId, {
        id: projectId,
        ...(has(project, "value") ? { value: project.value } : {}),
        ...(has(project, "paid") ? { paid: project.paid } : {}),
        ...(has(project, "paymentDue") ? { paymentDue: project.paymentDue } : {}),
      });
    }
    const { value: _value, paid: _paid, paymentDue: _paymentDue, ...delivery } = project;
    return delivery;
  });

  const normalizedScopeChanges = scopeChanges.map((change) => {
    const scopeChangeId = change.id;
    if (has(change, "fee")) {
      upsertById(scopeChangeFinancials, "id", scopeChangeId, {
        id: scopeChangeId,
        projectId: change.projectId,
        fee: change.fee,
      });
    }
    const { fee: _fee, ...delivery } = change;
    return delivery;
  });

  const normalizedTimeEntries = timeEntries.map((entry) => {
    const timeEntryId = entry.id;
    if (has(entry, "hourlyCostRate")) {
      upsertById(timeEntryCosts, "id", timeEntryId, {
        id: timeEntryId,
        projectId: entry.projectId,
        hourlyCostRate: entry.hourlyCostRate,
      });
    }
    const { hourlyCostRate: _hourlyCostRate, ...delivery } = entry;
    return delivery;
  });

  return {
    ...input,
    workspaceSchemaVersion: 2,
    projects: normalizedProjects,
    projectFinancials,
    scopeChanges: normalizedScopeChanges,
    scopeChangeFinancials,
    timeEntries: normalizedTimeEntries,
    timeEntryCosts,
  };
}


const validAmount = (value: unknown) =>
  typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= 1_000_000_000_000;

const uniqueRecords = (items: WorkspaceRecord[]) =>
  items.every((item) => Number.isSafeInteger(item.id)) &&
  new Set(items.map((item) => item.id)).size === items.length;

const hasOnlyKeys = (record: WorkspaceRecord, allowed: readonly string[]) =>
  Object.keys(record).every((key) => allowed.includes(key));

/** Server-side integrity checks for the normalized v2 Finance collections. */
export function validNormalizedWorkspaceFinancials(data: Record<string, unknown>): boolean {
  if (data.workspaceSchemaVersion !== 2) return false;
  const projects = records(data.projects);
  const scopeChanges = records(data.scopeChanges);
  const timeEntries = records(data.timeEntries);
  const projectFinancials = records(data.projectFinancials);
  const scopeChangeFinancials = records(data.scopeChangeFinancials);
  const timeEntryCosts = records(data.timeEntryCosts);
  if (
    !Array.isArray(data.projects) || !Array.isArray(data.scopeChanges) || !Array.isArray(data.timeEntries) ||
    !Array.isArray(data.projectFinancials) || !Array.isArray(data.scopeChangeFinancials) || !Array.isArray(data.timeEntryCosts) ||
    projectFinancials.length !== (data.projectFinancials as unknown[]).length ||
    scopeChangeFinancials.length !== (data.scopeChangeFinancials as unknown[]).length ||
    timeEntryCosts.length !== (data.timeEntryCosts as unknown[]).length ||
    projectFinancials.length > 500 || scopeChangeFinancials.length > 2_000 || timeEntryCosts.length > 10_000 ||
    !uniqueRecords(projectFinancials) || !uniqueRecords(scopeChangeFinancials) || !uniqueRecords(timeEntryCosts) ||
    projectFinancials.some((item) => !hasOnlyKeys(item, ["id", "value", "paid", "paymentDue"])) ||
    scopeChangeFinancials.some((item) => !hasOnlyKeys(item, ["id", "projectId", "fee"])) ||
    timeEntryCosts.some((item) => !hasOnlyKeys(item, ["id", "projectId", "hourlyCostRate"]))
  ) return false;

  const projectIds = new Set(projects.map((item) => item.id));
  const scopeChangeIds = new Set(scopeChanges.map((item) => item.id));
  const timeEntryIds = new Set(timeEntries.map((item) => item.id));
  if (
    projects.some((item) => ["value", "paid", "paymentDue"].some((key) => has(item, key))) ||
    scopeChanges.some((item) => has(item, "fee")) ||
    timeEntries.some((item) => has(item, "hourlyCostRate"))
  ) return false;

  const projectFinanceById = new Map(projectFinancials.map((item) => [item.id, item]));
  const scopeChangeFinanceById = new Map(scopeChangeFinancials.map((item) => [item.id, item]));
  if (!projects.every((project) => {
    const finance = projectFinanceById.get(project.id);
    return finance && validAmount(finance.value) && validAmount(finance.paid) &&
      (finance.paymentDue === undefined ||
        (typeof finance.paymentDue === "string" && finance.paymentDue.length <= 10 &&
          (!finance.paymentDue || Number.isFinite(Date.parse(finance.paymentDue)))));
  })) return false;

  if (!scopeChanges.every((change) => {
    const finance = scopeChangeFinanceById.get(change.id);
    return finance && finance.projectId === change.projectId && validAmount(finance.fee);
  })) return false;

  if (!projectFinancials.every((finance) => projectIds.has(finance.id))) return false;
  if (!scopeChangeFinancials.every((finance) =>
    scopeChangeIds.has(finance.id) &&
    scopeChanges.some((change) => change.id === finance.id && change.projectId === finance.projectId) &&
    validAmount(finance.fee),
  )) return false;
  if (!timeEntryCosts.every((cost) =>
    timeEntryIds.has(cost.id) &&
    timeEntries.some((entry) => entry.id === cost.id && entry.projectId === cost.projectId) &&
    validAmount(cost.hourlyCostRate),
  )) return false;

  for (const project of projects) {
    const finance = projectFinanceById.get(project.id)!;
    const approvedFees = scopeChanges
      .filter((change) => change.projectId === project.id && change.status === "Approved")
      .reduce((total, change) => total + (scopeChangeFinanceById.get(change.id)?.fee as number), 0);
    if ((finance.paid as number) > (finance.value as number) + approvedFees) return false;
  }
  return true;
}
