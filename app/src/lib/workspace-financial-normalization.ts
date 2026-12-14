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
  const legacy = input.workspaceSchemaVersion !== 2;

  const normalizedProjects = projects.map((project) => {
    const projectId = project.id;
    if (has(project, "value") || has(project, "paid") || has(project, "paymentDue")) {
      upsertById(projectFinancials, "projectId", projectId, {
        id: projectId,
        projectId,
        ...(has(project, "value") ? { value: project.value } : {}),
        ...(has(project, "paid") ? { paid: project.paid } : {}),
        ...(has(project, "paymentDue") ? { paymentDue: project.paymentDue } : {}),
      });
    } else if (legacy && !projectFinancials.some((item) => item.projectId === projectId)) {
      projectFinancials.push({ id: projectId, projectId, value: 0, paid: 0, paymentDue: "" });
    }
    const { value: _value, paid: _paid, paymentDue: _paymentDue, ...delivery } = project;
    return delivery;
  });

  const normalizedScopeChanges = scopeChanges.map((change) => {
    const scopeChangeId = change.id;
    if (has(change, "fee")) {
      upsertById(scopeChangeFinancials, "scopeChangeId", scopeChangeId, {
        id: scopeChangeId,
        scopeChangeId,
        projectId: change.projectId,
        fee: change.fee,
      });
    } else if (legacy && !scopeChangeFinancials.some((item) => item.scopeChangeId === scopeChangeId)) {
      scopeChangeFinancials.push({ id: scopeChangeId, scopeChangeId, projectId: change.projectId, fee: 0 });
    }
    const { fee: _fee, ...delivery } = change;
    return delivery;
  });

  const normalizedTimeEntries = timeEntries.map((entry) => {
    const timeEntryId = entry.id;
    if (has(entry, "hourlyCostRate")) {
      upsertById(timeEntryCosts, "timeEntryId", timeEntryId, {
        id: timeEntryId,
        timeEntryId,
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
