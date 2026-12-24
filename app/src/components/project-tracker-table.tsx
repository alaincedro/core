import { DataTable, type DataTableColumn } from "@/components/data-table";
import { StatusBadge } from "@/components/status-badge";
import type { Currency } from "@/lib/currencies";
import { formatDate } from "@/lib/format-date";

type Project = { id: number; name: string; client: string; status: string; due: string; value: number; paid: number };
type Task = { projectId: number | null; done: boolean };

export function ProjectTrackerTable<P extends Project>({ projects, tasks, currency, canReadFinance, getProjectValue, formatMoney, today, preferenceKey, onOpen }: {
  projects: P[];
  tasks: Task[];
  currency: Currency;
  canReadFinance: boolean;
  getProjectValue: (project: P) => number;
  formatMoney: (amount: number, currency: Currency) => string;
  today: string;
  preferenceKey: string;
  onOpen: (id: number) => void;
}) {
  const progress = (project: P) => {
    const own = tasks.filter((task) => task.projectId === project.id);
    return { done: own.filter((task) => task.done).length, total: own.length };
  };
  const balance = (project: P) => Math.max(0, getProjectValue(project) - project.paid);
  const columns: DataTableColumn<P>[] = [
    { key: "name", label: "Project", getValue: (project) => project.name },
    { key: "client", label: "Client", getValue: (project) => project.client },
    { key: "status", label: "Status", getValue: (project) => project.status, render: (project) => <StatusBadge status={project.status} /> },
    { key: "due", label: "Due", getValue: (project) => project.due, render: (project) => <span className={project.status !== "Completed" && project.due && project.due < today ? "font-semibold text-[var(--core-color-danger-text)]" : ""}>{formatDate(project.due)}</span> },
    { key: "tasks", label: "Tasks", getValue: (project) => { const { done, total } = progress(project); return total ? `${done} of ${total}` : ""; } },
    ...(canReadFinance ? [
      { key: "value", label: "Value", getValue: (project: P) => getProjectValue(project), render: (project: P) => <span className="core-numeric">{formatMoney(getProjectValue(project), currency)}</span> },
      { key: "balance", label: "Unpaid", getValue: (project: P) => balance(project), render: (project: P) => <span className="core-numeric">{balance(project) ? formatMoney(balance(project), currency) : "Paid"}</span> },
    ] : []),
  ];
  return <DataTable
    ariaLabel="Projects"
    preferenceKey={preferenceKey}
    exportFilename="projects.csv"
    searchPlaceholder="Filter projects"
    emptyMessage={projects.length ? "No projects match." : "No projects yet. Create one to track its tasks, dates and payments."}
    getRowKey={(project) => project.id}
    rows={projects}
    onOpen={(project) => onOpen(project.id)}
    columns={columns}
  />;
}
