export type MyDayTask = {
  id: number;
  title: string;
  projectId: number | null;
  due: string;
  done: boolean;
};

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

export type MyDayAction = {
  key: string;
  eyebrow: string;
  title: string;
  detail: string;
  target: string;
  label: string;
  tone: "attention" | "today" | "normal";
  taskId?: number;
};

type BuildMyDayActionsInput = {
  today: string;
  weekEnd: string;
  tasks: MyDayTask[];
  projects: MyDayProject[];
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
  projects,
  scopeChanges,
  getProjectValue,
  formatMoney,
}: BuildMyDayActionsInput): MyDayAction[] {
  const openTasks = tasks.filter((task) => !task.done);
  const overdueTasks = openTasks.filter((task) => task.due && task.due < today);
  const todayTasks = openTasks.filter((task) => task.due === today);
  const proposedChanges = scopeChanges.filter((change) => change.status === "Proposed");
  const unpaidProjects = projects.filter((project) => getProjectValue(project) > project.paid);
  const paymentOverdue = unpaidProjects.filter(
    (project) => project.paymentDue && project.paymentDue < today,
  );
  const upcomingProjects = projects.filter(
    (project) =>
      project.status !== "Completed" &&
      project.due &&
      project.due >= today &&
      project.due <= weekEnd,
  );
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
    ...paymentOverdue.map((project) => ({
      key: `payment-${project.id}`,
      eyebrow: "PAYMENT FOLLOW-UP",
      title: `${formatMoney(getProjectValue(project) - project.paid)} outstanding`,
      detail: `${project.client} · ${project.name} · Payment due ${project.paymentDue}`,
      target: "Projects",
      label: "Review balance",
      tone: "attention" as const,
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
