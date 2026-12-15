import { useState, type ReactNode } from "react";
import { DataTable } from "@/components/data-table";
import type { Currency } from "@/lib/currencies";

type ProjectRow = {
  id: number;
  name: string;
  client: string;
  status: string;
  due: string;
  tasksTotal: number;
  tasksDone: number;
  milestonesTotal: number;
  milestonesDone: number;
  value: number;
};

type ProjectInput = {
  id: number;
  name: string;
  client: string;
  status: string;
  due: string;
  milestones?: { id: number; title: string; due: string; done: boolean }[];
  value: number;
  paid: number;
};

type TaskInput = { projectId: number | null; done: boolean };

export function ProjectTrackerTable({
  projects,
  tasks,
  currency,
  canReadFinance,
  getProjectValue,
  preferenceKey,
  children,
}: {
  projects: ProjectInput[];
  tasks: TaskInput[];
  currency: Currency;
  canReadFinance: boolean;
  getProjectValue: (project: ProjectInput) => number;
  preferenceKey: string;
  children: ReactNode;
}) {
  const [view, setView] = useState<"table" | "cards">("table");
  const rows: ProjectRow[] = projects.map((project) => {
    const projectTasks = tasks.filter((task) => task.projectId === project.id);
    const milestones = project.milestones || [];
    return {
      id: project.id,
      name: project.name,
      client: project.client || "Unassigned",
      status: project.status,
      due: project.due || "No deadline",
      tasksTotal: projectTasks.length,
      tasksDone: projectTasks.filter((task) => task.done).length,
      milestonesTotal: milestones.length,
      milestonesDone: milestones.filter((milestone) => milestone.done).length,
      value: canReadFinance ? getProjectValue(project) : 0,
    };
  });
  const money = (value: number) => new Intl.NumberFormat(undefined, {
    style: "currency",
    currency,
    maximumFractionDigits: ["RWF", "UGX", "TZS"].includes(currency) ? 0 : 2,
  }).format(Number.isFinite(value) ? value : 0);

  return (
    <>
      <div className="mb-4 inline-flex rounded-lg border border-[var(--core-color-border-default)] bg-white p-1" role="group" aria-label="Project tracker view">
        <button type="button" aria-pressed={view === "table"} onClick={() => setView("table")} className={"rounded-md px-3 py-2 text-xs font-semibold " + (view === "table" ? "bg-[var(--core-color-accent-subtle)] text-[var(--core-color-accent-hover)]" : "text-[var(--core-color-text-secondary)]")}>Table</button>
        <button type="button" aria-pressed={view === "cards"} onClick={() => setView("cards")} className={"rounded-md px-3 py-2 text-xs font-semibold " + (view === "cards" ? "bg-[var(--core-color-accent-subtle)] text-[var(--core-color-accent-hover)]" : "text-[var(--core-color-text-secondary)]")}>Project cards</button>
      </div>
      {view === "table" ? (
        <DataTable
          ariaLabel="Project tracker records"
          preferenceKey={preferenceKey}
          exportFilename="projects.csv"
          searchPlaceholder="Search project, client, status or delivery date…"
          emptyMessage={projects.length ? "No projects match your search." : "No projects yet. Create a project to track delivery, milestones and progress."}
          getRowKey={(row) => row.id}
          rows={rows}
          columns={[
            { key: "name", label: "Project", getValue: (row) => row.name },
            { key: "client", label: "Client", getValue: (row) => row.client },
            { key: "status", label: "Status", getValue: (row) => row.status },
            { key: "due", label: "Delivery", getValue: (row) => row.due },
            { key: "tasks", label: "Tasks", getValue: (row) => row.tasksDone + "/" + row.tasksTotal + " complete" },
            { key: "milestones", label: "Milestones", getValue: (row) => row.milestonesDone + "/" + row.milestonesTotal + " complete" },
            ...(canReadFinance ? [{ key: "value", label: "Project value", getValue: (row: ProjectRow) => money(row.value) }] : []),
            { key: "actions", label: "Details", getValue: () => "Open", sortable: false, searchable: false, render: () => <button type="button" onClick={() => setView("cards")} className="rounded-lg border border-[var(--core-color-border-subtle)] bg-[var(--core-color-accent-subtle)] px-3 py-1.5 text-xs font-semibold text-[var(--core-color-accent-hover)]">Open project cards</button> },
          ]}
        />
      ) : children}
    </>
  );
}
