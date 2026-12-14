import { CURRENCIES } from "./currencies.ts";

type WorkspaceProject = {
  id: number;
  value?: number;
  paid?: number;
};

type ScopeChange = {
  projectId: number;
  fee?: number;
  status: string;
};

const currencies = new Set<string>(CURRENCIES);
const projectStatuses = new Set(["Discovery", "Proposal sent", "In progress", "Completed"]);
const isRecord = (value: unknown): value is Record<string, unknown> =>
  Boolean(value) && typeof value === "object" && !Array.isArray(value);
const isStoredAmount = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value) && value >= 0;
const isNumericInput = (value: unknown) =>
  value !== null &&
  value !== undefined &&
  value !== "" &&
  Number.isFinite(Number(value)) &&
  Number(value) >= 0;
const isShortText = (value: unknown, max: number): value is string =>
  typeof value === "string" && value.length <= max;
const isUniqueIds = (items: unknown[]) => {
  const ids = items.map((item) => (item as Record<string, unknown>)?.id);
  return (
    ids.every((id) => typeof id === "number" && Number.isFinite(id)) &&
    new Set(ids).size === ids.length
  );
};

export function validWorkspaceData(data: Record<string, unknown>) {
  if (
    !Array.isArray(data.clients) ||
    !Array.isArray(data.projects) ||
    !Array.isArray(data.expenses)
  ) {
    return false;
  }
  const clients = data.clients;
  const leads = data.leads === undefined ? [] : data.leads;
  const savedProposals = data.savedProposals === undefined ? [] : data.savedProposals;
  const projects = data.projects;
  const expenses = data.expenses;
  const tasks = data.tasks === undefined ? [] : data.tasks;
  const timeEntries = data.timeEntries === undefined ? [] : data.timeEntries;
  const scopeChanges = data.scopeChanges === undefined ? [] : data.scopeChanges;
  const paymentRecords = data.paymentRecords === undefined ? [] : data.paymentRecords;
  const digitalProducts = data.digitalProducts === undefined ? [] : data.digitalProducts;
  const projectFinancials = data.projectFinancials === undefined ? [] : data.projectFinancials;
  const scopeChangeFinancials = data.scopeChangeFinancials === undefined ? [] : data.scopeChangeFinancials;
  const timeEntryCosts = data.timeEntryCosts === undefined ? [] : data.timeEntryCosts;
  const notificationReadIds = data.notificationReadIds === undefined ? [] : data.notificationReadIds;
  const mutedNotificationCategories = data.mutedNotificationCategories === undefined ? [] : data.mutedNotificationCategories;
  if (
    !Array.isArray(notificationReadIds) || notificationReadIds.length > 5_000 ||
    !notificationReadIds.every((id) => isShortText(id, 300)) ||
    !Array.isArray(mutedNotificationCategories) || mutedNotificationCategories.length > 5 ||
    !mutedNotificationCategories.every((category) => ["Tasks", "Sales", "Projects", "Finance", "Proposals"].includes(String(category)))
  ) return false;

  if (
    clients.length > 500 ||
    !Array.isArray(leads) ||
    leads.length > 2_000 ||
    !Array.isArray(savedProposals) ||
    savedProposals.length > 2_000 ||
    projects.length > 500 ||
    expenses.length > 500 ||
    !Array.isArray(tasks) ||
    tasks.length > 2_000 ||
    !Array.isArray(timeEntries) ||
    timeEntries.length > 10_000 ||
    !Array.isArray(scopeChanges) ||
    scopeChanges.length > 2_000 ||
    !Array.isArray(paymentRecords) ||
    paymentRecords.length > 10_000 ||
    !Array.isArray(digitalProducts) ||
    digitalProducts.length > 500 ||
    !Array.isArray(projectFinancials) || projectFinancials.length > 500 ||
    !Array.isArray(scopeChangeFinancials) || scopeChangeFinancials.length > 2_000 ||
    !Array.isArray(timeEntryCosts) || timeEntryCosts.length > 10_000 ||
    (data.workspaceSchemaVersion !== undefined && data.workspaceSchemaVersion !== 1 && data.workspaceSchemaVersion !== 2)
  )
    return false;
  if (
    !isUniqueIds(clients) ||
    !isUniqueIds(leads) ||
    !isUniqueIds(savedProposals) ||
    !isUniqueIds(projects) ||
    !isUniqueIds(expenses) ||
    !isUniqueIds(tasks) ||
    !isUniqueIds(timeEntries) ||
    !isUniqueIds(scopeChanges) ||
    !isUniqueIds(paymentRecords) ||
    !isUniqueIds(digitalProducts) ||
    !isUniqueIds(projectFinancials) ||
    !isUniqueIds(scopeChangeFinancials) ||
    !isUniqueIds(timeEntryCosts)
  )
    return false;

  if (
    !clients.every(
      (item) =>
        isRecord(item) &&
        isShortText(item.name, 200) &&
        isShortText(item.email, 254) &&
        isShortText(item.company, 200) &&
        (item.phone === undefined || isShortText(item.phone, 40)) &&
        (item.notes === undefined || isShortText(item.notes, 10_000)),
    )
  )
    return false;

  if (
    !leads.every(
      (item) =>
        isRecord(item) &&
        isShortText(item.name, 200) &&
        item.name.trim().length > 0 &&
        isShortText(item.email, 254) &&
        isShortText(item.company, 200) &&
        isShortText(item.source, 80) &&
        isStoredAmount(item.value) &&
        isShortText(item.nextFollowUp, 10) &&
        (!item.nextFollowUp || Number.isFinite(Date.parse(item.nextFollowUp))) &&
        (item.clientId === undefined || (typeof item.clientId === "number" && clients.some((client) => (client as Record<string, unknown>).id === item.clientId))) &&
        (item.assigneeEmail === undefined || isShortText(item.assigneeEmail, 254)) &&
        (item.sourceSubmissionId === undefined || (isShortText(item.sourceSubmissionId, 100) && item.sourceSubmissionId.startsWith("wcs_"))) &&
        (item.phone === undefined || isShortText(item.phone, 40)) &&
        (item.sourceMessage === undefined || isShortText(item.sourceMessage, 4_000)) &&
        (item.nextAction === undefined || isShortText(item.nextAction, 500)) &&
        (item.createdAt === undefined || (typeof item.createdAt === "string" && Number.isFinite(Date.parse(item.createdAt)))) &&
        (item.lastContactedAt === undefined || (typeof item.lastContactedAt === "string" && Number.isFinite(Date.parse(item.lastContactedAt)))) &&
        ["New", "Qualified", "Proposal", "Won", "Lost"].includes(String(item.status)),
    )
  )
    return false;

  if (
    !savedProposals.every(
      (item) =>
        isRecord(item) &&
        isShortText(item.client, 200) &&
        item.client.trim().length > 0 &&
        isShortText(item.clientEmail, 254) &&
        isShortText(item.clientCompany, 200) &&
        isShortText(item.contactName, 200) &&
        isShortText(item.project, 200) &&
        item.project.trim().length > 0 &&
        isShortText(item.deliverables, 20_000) &&
        item.deliverables.trim().length > 0 &&
        isShortText(item.timeline, 2_000) &&
        isStoredAmount(item.amount) &&
        item.amount > 0 &&
        isShortText(item.terms, 10_000) &&
        currencies.has(String(item.currency)) &&
        ["Draft", "Sent", "Accepted", "Declined"].includes(String(item.status)) &&
        typeof item.createdAt === "string" &&
        Number.isFinite(Date.parse(item.createdAt)) &&
        (item.leadId === null || (typeof item.leadId === "number" && leads.some((lead) => (lead as Record<string, unknown>).id === item.leadId))) &&
        (item.clientId === undefined || (typeof item.clientId === "number" && clients.some((client) => (client as Record<string, unknown>).id === item.clientId))) &&
        (item.sentAt === undefined || (typeof item.sentAt === "string" && Number.isFinite(Date.parse(item.sentAt)))) &&
(item.invoiceNumber === undefined || isShortText(item.invoiceNumber, 40)) &&
(item.invoiceCreatedAt === undefined || (typeof item.invoiceCreatedAt === "string" && Number.isFinite(Date.parse(item.invoiceCreatedAt)))) &&
((item.invoiceNumber === undefined) === (item.invoiceCreatedAt === undefined)) &&
(item.invoiceNumber === undefined || (item.documentType === "quotation" && item.status === "Accepted" && typeof item.projectId === "number")) &&
        (item.status !== "Accepted" || (typeof item.projectId === "number" && projects.some((project) => (project as Record<string, unknown>).id === item.projectId) && typeof item.acceptedAt === "string" && Number.isFinite(Date.parse(item.acceptedAt)))) &&
        (item.status === "Accepted" || (item.projectId === undefined && item.acceptedAt === undefined)),
    )
  )
    return false;

  if (
    !projects.every(
      (item) =>
        isRecord(item) &&
        isShortText(item.name, 200) &&
        isShortText(item.client, 200) &&
        (item.clientId === undefined || (typeof item.clientId === "number" && clients.some((client) => (client as Record<string, unknown>).id === item.clientId))) &&
        projectStatuses.has(String(item.status)) &&
        ((item.value !== undefined && item.paid !== undefined && isStoredAmount(item.value) && isStoredAmount(item.paid)) ||
          (projectFinancials.some((finance) => isRecord(finance) && finance.projectId === item.id && isStoredAmount(finance.value) && isStoredAmount(finance.paid)))) &&
        (data.workspaceSchemaVersion !== 2 || (item.value === undefined && item.paid === undefined && item.paymentDue === undefined)) &&
        isShortText(item.due, 10) &&
        (item.paymentDue === undefined || (isShortText(item.paymentDue, 10) && (!item.paymentDue || Number.isFinite(Date.parse(item.paymentDue))))) &&
        (item.estimatedHours === undefined || isStoredAmount(item.estimatedHours)) &&
        (item.scopeSummary === undefined || isShortText(item.scopeSummary, 20_000)) &&
        (item.includedRevisions === undefined ||
          (Number.isInteger(item.includedRevisions) && Number(item.includedRevisions) >= 0)) &&
        (item.usedRevisions === undefined ||
          (Number.isInteger(item.usedRevisions) && Number(item.usedRevisions) >= 0)) &&
        (item.milestones === undefined ||
          (Array.isArray(item.milestones) && item.milestones.length <= 100 && isUniqueIds(item.milestones) &&
            item.milestones.every((milestone) => isRecord(milestone) &&
              isShortText(milestone.title, 200) && milestone.title.trim().length > 0 &&
              isShortText(milestone.due, 10) && (!milestone.due || Number.isFinite(Date.parse(milestone.due))) &&
              typeof milestone.done === "boolean"))),
    )
  )
    return false;

  const projectIds = new Set(projects.map((item) => (item as WorkspaceProject).id));
  if (
    !expenses.every(
      (item) =>
        isRecord(item) &&
        isShortText(item.label, 200) &&
        isStoredAmount(item.amount) &&
        (item.projectId === undefined ||
          item.projectId === null ||
          (typeof item.projectId === "number" && projectIds.has(item.projectId))),
    )
  )
    return false;

  if (
    !tasks.every(
      (item) =>
        isRecord(item) &&
        isShortText(item.title, 500) &&
        typeof item.done === "boolean" &&
        isShortText(item.due, 10) &&
        (item.assigneeEmail === undefined || isShortText(item.assigneeEmail, 254)) &&
        (item.priority === undefined || ["Low", "Normal", "High", "Urgent"].includes(String(item.priority))) &&
        (item.recurrence === undefined || (["Weekly", "Monthly"].includes(String(item.recurrence)) && isShortText(item.due, 10) && item.due.length > 0)) &&
        (item.projectId === null ||
          (typeof item.projectId === "number" && projectIds.has(item.projectId))) &&
        (item.dependsOnTaskId === undefined || item.dependsOnTaskId === null ||
          (typeof item.dependsOnTaskId === "number" && item.dependsOnTaskId !== item.id &&
            tasks.some((other) => isRecord(other) && other.id === item.dependsOnTaskId && other.projectId === item.projectId))),
    )
  )
    return false;

  const taskRecords = tasks as Record<string, unknown>[];
  const taskById = new Map(taskRecords.map((task) => [Number(task.id), task]));
  const visitingTasks = new Set<number>();
  const visitedTasks = new Set<number>();
  const hasTaskDependencyCycle = (taskId: number): boolean => {
    if (visitingTasks.has(taskId)) return true;
    if (visitedTasks.has(taskId)) return false;
    visitingTasks.add(taskId);
    const dependencyId = Number(taskById.get(taskId)?.dependsOnTaskId);
    const hasCycle = Number.isFinite(dependencyId) && dependencyId > 0 && taskById.has(dependencyId)
      ? hasTaskDependencyCycle(dependencyId)
      : false;
    visitingTasks.delete(taskId);
    visitedTasks.add(taskId);
    return hasCycle;
  };
  if (taskRecords.some((task) => hasTaskDependencyCycle(Number(task.id)))) return false;

  if (timeEntries.filter((item) => isRecord(item) && item.endedAt === null).length > 1)
    return false;
  if (
    !timeEntries.every(
      (item) =>
        isRecord(item) &&
        typeof item.projectId === "number" &&
        projectIds.has(item.projectId) &&
        isShortText(item.description, 300) &&
        typeof item.startedAt === "string" &&
        Number.isFinite(Date.parse(item.startedAt)) &&
        (item.hourlyCostRate === undefined || isStoredAmount(item.hourlyCostRate)) &&
        (data.workspaceSchemaVersion !== 2 || item.hourlyCostRate === undefined) &&
        (item.endedAt === null ||
          (typeof item.endedAt === "string" &&
            Number.isFinite(Date.parse(item.endedAt)) &&
            Date.parse(item.endedAt) >= Date.parse(item.startedAt))),
    )
  )
    return false;

  if (
    !scopeChanges.every(
      (item) =>
        isRecord(item) &&
        typeof item.projectId === "number" &&
        projectIds.has(item.projectId) &&
        isShortText(item.title, 200) &&
        isShortText(item.description, 4_000) &&
        (item.fee === undefined || isStoredAmount(item.fee)) &&
        (data.workspaceSchemaVersion !== 2 || item.fee === undefined) &&
        (item.fee !== undefined || scopeChangeFinancials.some((finance) => isRecord(finance) && finance.scopeChangeId === item.id && isStoredAmount(finance.fee))) &&
        isStoredAmount(item.hours) &&
        ["Proposed", "Approved", "Declined"].includes(String(item.status)) &&
        isShortText(item.clientApprovalReference, 300) &&
        typeof item.createdAt === "string" &&
        Number.isFinite(Date.parse(item.createdAt)) &&
        (item.status !== "Approved" ||
          (String(item.clientApprovalReference).trim().length > 0 &&
            typeof item.approvedAt === "string" &&
            Number.isFinite(Date.parse(item.approvedAt)))),
    )
  )
    return false;

  if (
    !projectFinancials.every((item) =>
      isRecord(item) &&
      typeof item.projectId === "number" && projectIds.has(item.projectId) &&
      item.id === item.projectId &&
      isStoredAmount(item.value) && isStoredAmount(item.paid) &&
      (item.paymentDue === undefined || (isShortText(item.paymentDue, 10) && (!item.paymentDue || Number.isFinite(Date.parse(item.paymentDue))))),
    )
  ) return false;

  if (
    !scopeChangeFinancials.every((item) =>
      isRecord(item) &&
      typeof item.scopeChangeId === "number" &&
      scopeChanges.some((change) => isRecord(change) && change.id === item.scopeChangeId && change.projectId === item.projectId) &&
      item.id === item.scopeChangeId &&
      isStoredAmount(item.fee),
    )
  ) return false;

  if (
    !timeEntryCosts.every((item) =>
      isRecord(item) &&
      typeof item.timeEntryId === "number" &&
      timeEntries.some((entry) => isRecord(entry) && entry.id === item.timeEntryId && entry.projectId === item.projectId) &&
      item.id === item.timeEntryId &&
      isStoredAmount(item.hourlyCostRate),
    )
  ) return false;

  if (
    !paymentRecords.every(
      (item) =>
        isRecord(item) &&
        typeof item.projectId === "number" && projectIds.has(item.projectId) &&
        isStoredAmount(item.amount) && item.amount > 0 &&
        typeof item.date === "string" && Number.isFinite(Date.parse(item.date)) &&
        isShortText(item.method, 80) && isShortText(item.note, 300),
    )
  ) return false;

  for (const project of projects as WorkspaceProject[]) {
    const financial = (projectFinancials as Record<string, unknown>[]).find((item) => item.projectId === project.id);
    const value = typeof financial?.value === "number" ? financial.value : project.value;
    const paid = typeof financial?.paid === "number" ? financial.paid : project.paid;
    const approvedFees = (scopeChanges as ScopeChange[])
      .filter((change) => change.projectId === project.id && change.status === "Approved")
      .reduce((total, change) => {
        const finance = (scopeChangeFinancials as Record<string, unknown>[]).find((item) => item.scopeChangeId === (change as Record<string, unknown>).id);
        return total + (typeof finance?.fee === "number" ? finance.fee : change.fee ?? 0);
      }, 0);
    if (typeof paid === "number" && typeof value === "number" && paid > value + approvedFees) return false;
  }

  if (
    !digitalProducts.every((item) =>
      isRecord(item) &&
      isShortText(item.name, 200) && item.name.trim().length > 0 &&
      isShortText(item.description, 3_000) &&
      isShortText(item.category, 80) &&
      ["Download", "Template", "Course", "Audio & video", "Software", "Other"].includes(String(item.kind)) &&
      isStoredAmount(item.price) &&
      currencies.has(String(item.currency)) &&
      ["Draft", "Ready", "Published"].includes(String(item.status)) &&
      typeof item.createdAt === "string" && Number.isFinite(Date.parse(item.createdAt)) &&
      (item.file === undefined || (
        isRecord(item.file) &&
        isShortText(item.file.name, 180) && item.file.name.trim().length > 0 &&
        isShortText(item.file.contentType, 100) &&
        isStoredAmount(item.file.sizeBytes) && item.file.sizeBytes > 0 && item.file.sizeBytes <= 25 * 1024 * 1024
      )),
    )
  ) return false;

  if (data.currency !== undefined && !currencies.has(String(data.currency))) return false;
  if (data.rateInputs !== undefined) {
    const rateInputs = data.rateInputs;
    if (
      !isRecord(rateInputs) ||
      !["monthlyPay", "expenses", "hours", "projectHours", "contingency"].every((key) =>
        isNumericInput(rateInputs[key]),
      ) ||
      Number(rateInputs.hours) <= 0 ||
      (rateInputs.targetMargin !== undefined &&
        (!isNumericInput(rateInputs.targetMargin) || Number(rateInputs.targetMargin) > 90))
    )
      return false;
  }
  if (data.proposal !== undefined) {
    const proposal = data.proposal;
    if (
      !isRecord(proposal) ||
      !["client", "project", "deliverables", "timeline", "amount", "terms"].every((key) =>
        isShortText(proposal[key], 20_000),
      ) ||
      (proposal.leadId !== undefined &&
        proposal.leadId !== "" &&
        (!isShortText(proposal.leadId, 20) ||
          !leads.some((lead) => (lead as Record<string, unknown>).id === Number(proposal.leadId))))
    )
      return false;
  }
  return true;
}


/**
 * Validate the transport shape of a server-projected organization workspace.
 * Canonical relationship integrity is checked on the server against the full
 * snapshot; this client-side check must not reject safe redacted references.
 */
export function validWorkspaceReadProjection(value: unknown): value is Record<string, unknown> {
  return isRecord(value) && Array.isArray(value.clients) && Array.isArray(value.projects) && Array.isArray(value.expenses);
}
