export type MyDayTask = {
  id: number;
  title: string;
  projectId: number | null;
  due: string;
  done: boolean;
  priority?: "Low" | "Normal" | "High" | "Urgent";
};

export type MyDayLead = {
  id: number;
  name: string;
  company?: string;
  status: string;
  source: string;
  nextFollowUp: string;
  nextAction?: string;
};

/** Count open leads whose recorded follow-up date is before the workspace's local today. */
export function countOverdueLeadFollowUps(leads: MyDayLead[], today: string): number {
  return leads.filter((lead) => lead.status !== "Won" && lead.status !== "Lost" && Boolean(lead.nextFollowUp) && lead.nextFollowUp < today).length;
}

export type MyDayProject = {
  id: number;
  name: string;
  client: string;
  status: string;
  value: number;
  paid: number;
  due: string;
  paymentDue?: string;
};

export type MyDayScopeChange = {
  id: number;
  projectId: number;
  title: string;
  status: string;
};

export type MyDayFinanceProject = {
  id: number;
  value: number;
  paid: number;
  paymentDue?: string;
};

export type MyDayAction = {
  key: string;
  eyebrow: string;
  title: string;
  detail: string;
  target: string;
  label: string;
  tone: "attention" | "today" | "normal";
  taskId?: number;
  leadId?: number;
};

type BuildMyDayActionsInput = {
  today: string;
  weekEnd: string;
  tasks: MyDayTask[];
  leads?: MyDayLead[];
  projects: MyDayProject[];
  financeOnlyProjects?: MyDayFinanceProject[];
  scopeChanges: MyDayScopeChange[];
  getProjectValue: (project: MyDayProject) => number;
  formatMoney: (amount: number) => string;
};

/**
 * Build a short, explainable action queue from saved workspace records.
 * Priority order is deliberate: approvals, overdue work, today's work,
 * overdue collections, near-term delivery, other balances, then later tasks.
 */
export function buildMyDayActions({
  today,
  weekEnd,
  tasks,
  leads = [],
  projects,
  financeOnlyProjects = [],
  scopeChanges,
  getProjectValue,
  formatMoney,
}: BuildMyDayActionsInput): MyDayAction[] {
  const priorityRank: Record<NonNullable<MyDayTask["priority"]>, number> = {
    Urgent: 0,
    High: 1,
    Normal: 2,
    Low: 3,
  };
  const compareTasks = (a: MyDayTask, b: MyDayTask) =>
    (priorityRank[a.priority || "Normal"] - priorityRank[b.priority || "Normal"]) ||
    (a.due || "9999-12-31").localeCompare(b.due || "9999-12-31") ||
    a.id - b.id;
  const openTasks = tasks.filter((task) => !task.done);
  const overdueLeads = leads
    .filter((lead) => lead.status !== "Won" && lead.status !== "Lost" && lead.nextFollowUp && lead.nextFollowUp < today)
    .sort((a, b) => a.nextFollowUp.localeCompare(b.nextFollowUp) || a.name.localeCompare(b.name) || a.id - b.id);
  const upcomingLeads = leads
    .filter((lead) => lead.status !== "Won" && lead.status !== "Lost" && lead.nextFollowUp && lead.nextFollowUp >= today && lead.nextFollowUp <= weekEnd)
    .sort((a, b) => a.nextFollowUp.localeCompare(b.nextFollowUp) || a.name.localeCompare(b.name) || a.id - b.id);
  const overdueTasks = openTasks.filter((task) => task.due && task.due < today).sort(compareTasks);
  const todayTasks = openTasks.filter((task) => task.due === today).sort(compareTasks);
  const proposedChanges = scopeChanges
    .filter((change) => change.status === "Proposed")
    .sort((a, b) => a.id - b.id);
  const unpaidProjects = projects
    .filter((project) => getProjectValue(project) > project.paid)
    .sort((a, b) =>
      (a.paymentDue || "9999-12-31").localeCompare(b.paymentDue || "9999-12-31") ||
      (getProjectValue(b) - b.paid) - (getProjectValue(a) - a.paid) ||
      a.name.localeCompare(b.name) ||
      a.id - b.id,
    );
  const paymentOverdue = unpaidProjects.filter(
    (project) => project.paymentDue && project.paymentDue < today,
  );
  const upcomingProjects = projects
    .filter(
      (project) =>
        project.status !== "Completed" &&
        project.due &&
        project.due >= today &&
        project.due <= weekEnd,
    )
    .sort((a, b) => a.due.localeCompare(b.due) || a.name.localeCompare(b.name) || a.id - b.id);
  const projectName = (projectId: number | null) =>
    projects.find((project) => project.id === projectId)?.name || "Unlinked task";

  return [
    ...proposedChanges.map((change) => ({
      key: `scope-${change.id}`,
      eyebrow: "CLIENT APPROVAL",
      title: `Resolve “${change.title}”`,
      detail:
        "A proposed scope change is waiting. Confirm the fee, time and approval evidence before doing the extra work.",
      target: "Scope Control",
      label: "Review change",
      tone: "attention" as const,
    })),
    ...overdueLeads.map((lead) => ({
      key: `lead-overdue-${lead.id}`,
      eyebrow: "LEAD FOLLOW-UP OVERDUE",
      title: lead.name + (lead.company ? ` · ${lead.company}` : ""),
      detail: `Follow up by ${lead.nextFollowUp}. ${lead.nextAction ? "Next action: " + lead.nextAction + ". " : ""}${lead.status} opportunity from ${lead.source}.`,
      target: "Leads",
      label: "Open lead",
      tone: "attention" as const,
      leadId: lead.id,
    })),
    ...overdueTasks.map((task) => ({
      key: `task-${task.id}`,
      eyebrow: "OVERDUE TASK",
      title: task.title,
      detail: `${projectName(task.projectId)} · Due ${task.due}`,
      target: "Tasks",
      label: "Open task",
      tone: "attention" as const,
      taskId: task.id,
    })),
    ...todayTasks.map((task) => ({
      key: `today-${task.id}`,
      eyebrow: "DUE TODAY",
      title: task.title,
      detail: projectName(task.projectId),
      target: "Tasks",
      label: "Open task",
      tone: "today" as const,
      taskId: task.id,
    })),
    ...upcomingLeads.map((lead) => ({
      key: `lead-upcoming-${lead.id}`,
      eyebrow: "LEAD FOLLOW-UP THIS WEEK",
      title: lead.name + (lead.company ? ` · ${lead.company}` : ""),
      detail: `Follow up by ${lead.nextFollowUp}. ${lead.status} opportunity from ${lead.source}.`,
      target: "Leads",
      label: "Open lead",
      tone: "today" as const,
      leadId: lead.id,
    })),
    ...paymentOverdue.map((project) => ({
      key: `payment-${project.id}`,
      eyebrow: "PAYMENT FOLLOW-UP",
      title: `${formatMoney(getProjectValue(project) - project.paid)} outstanding`,
      detail: `${project.client} · ${project.name} · Payment due ${project.paymentDue}`,
      target: "Projects",
      label: "Review balance",
      tone: "attention" as const,
    })),
    ...financeOnlyProjects
      .filter((project) => project.paymentDue && project.paymentDue < today && project.value > project.paid)
      .sort((a, b) => (a.paymentDue || "").localeCompare(b.paymentDue || "") || a.id - b.id)
      .map((project) => ({
        key: `finance-payment-${project.id}`,
        eyebrow: "PAYMENT FOLLOW-UP",
        title: `${formatMoney(project.value - project.paid)} outstanding`,
        detail: `Restricted project #${project.id} · Payment due ${project.paymentDue}`,
        target: "Expenses",
        label: "Review balance",
        tone: "attention" as const,
      })),
    ...financeOnlyProjects
      .filter((project) => project.value > project.paid && !(project.paymentDue && project.paymentDue < today))
      .sort((a, b) => (b.value - b.paid) - (a.value - a.paid) || a.id - b.id)
      .map((project) => ({
        key: `finance-balance-${project.id}`,
        eyebrow: "OPEN BALANCE",
        title: `${formatMoney(project.value - project.paid)} to collect`,
        detail: `Restricted project #${project.id}${project.paymentDue ? ` · Due ${project.paymentDue}` : " · No payment due date recorded"}`,
        target: "Expenses",
        label: "Review balance",
        tone: "normal" as const,
      })),
    ...upcomingProjects.map((project) => ({
      key: `deadline-${project.id}`,
      eyebrow: "UPCOMING DEADLINE",
      title: project.name,
      detail: `${project.client} · Due ${project.due}`,
      target: "Projects",
      label: "Review project",
      tone: "today" as const,
    })),
    ...unpaidProjects
      .filter((project) => !paymentOverdue.some((item) => item.id === project.id))
      .map((project) => ({
        key: `balance-${project.id}`,
        eyebrow: "OPEN BALANCE",
        title: `${formatMoney(getProjectValue(project) - project.paid)} to collect`,
        detail: `${project.client} · ${project.name}${project.paymentDue ? ` · Due ${project.paymentDue}` : " · No payment due date recorded"}`,
        target: "Projects",
        label: "Review balance",
        tone: "normal" as const,
      })),
    ...openTasks
      .filter((task) => !task.due || task.due > today)
      .filter((task) => !todayTasks.some((item) => item.id === task.id))
      .sort(compareTasks)
      .map((task) => ({
        key: `later-${task.id}`,
        eyebrow: "NEXT TASK",
        title: task.title,
        detail: `${projectName(task.projectId)}${task.due ? ` · Due ${task.due}` : " · No due date"}`,
        target: "Tasks",
        label: "Open task",
        tone: "normal" as const,
        taskId: task.id,
      })),
  ].slice(0, 8);
}

/** Route the My Day queue shortcut to the highest-priority visible work. */
export function getMyDayQueueTarget(actions: MyDayAction[]): string | null {
  return actions[0]?.target ?? null;
}
