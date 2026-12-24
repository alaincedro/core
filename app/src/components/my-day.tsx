import { formatDate } from "@/lib/format-date";
import type { MyDayAction } from "@/lib/my-day";
import { StatStrip, type Stat } from "@/components/stat-strip";
import { MenuIcon } from "@/components/workspace-sidebar";

type SetupStep = { title: string; target: string; done: boolean; canCreate: boolean };
type ActiveProject = { id: number; name: string; client: string; due: string };

export function MyDay({ today, actions, stats, projects, showProjects, setupSteps, onOpen, onCreate, onCompleteTask }: {
  today: string;
  actions: MyDayAction[];
  stats: Stat[];
  projects: ActiveProject[];
  showProjects: boolean;
  setupSteps: SetupStep[];
  onOpen: (target: string, recordId?: number) => void;
  onCreate: (target: string) => void;
  onCompleteTask: (taskId: number) => void;
}) {
  const completedSteps = setupSteps.filter((step) => step.done).length;
  const nextStep = setupSteps.find((step) => !step.done && step.canCreate);
  const urgent = actions.filter((action) => action.tone === "attention").length;
  const summary = urgent ? `${urgent} overdue or waiting for a decision` : actions.length ? "Nothing overdue" : "Nothing needs you right now";

  return (
    <div className="space-y-5">
      <p className="text-sm text-[var(--core-color-text-secondary)]">
        {new Date(`${today}T12:00:00`).toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" })} · {summary}
      </p>

      <StatStrip stats={stats} onOpen={onOpen} />

      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-5 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <section className="fos-card" aria-labelledby="needs-attention">
          <h2 id="needs-attention" className="border-b border-[var(--core-color-border-default)] px-5 py-3.5 text-sm">What needs your attention</h2>
          {actions.length > 0 ? (
            <ul className="divide-y divide-[var(--core-color-border-subtle)]">
              {actions.map((action) => (
                <li key={action.key} className="flex items-center gap-3 pl-5 hover:bg-[var(--core-color-canvas)]">
                  {action.taskId !== undefined
                    ? <input type="checkbox" checked={false} onChange={() => onCompleteTask(action.taskId!)} aria-label={`Mark ${action.title} complete`} className="h-4 w-4 shrink-0" />
                    : <span aria-hidden="true" className="grid h-4 w-4 shrink-0 place-items-center"><span className={`h-2 w-2 rounded-full ${action.tone === "attention" ? "bg-[#D08A1E]" : "bg-[var(--core-color-border-strong)]"}`} /></span>}
                  <button type="button" onClick={() => onOpen(action.target, action.leadId ?? action.projectId)} className="flex min-w-0 flex-1 flex-col gap-1 py-3 pr-5 text-left sm:flex-row sm:items-center sm:gap-4">
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">{action.title}</span>
                      <span className="block truncate text-xs leading-5 text-[var(--core-color-text-secondary)]">{action.detail}</span>
                    </span>
                    <span className={`shrink-0 text-xs ${action.tone === "attention" ? "font-semibold text-[var(--core-color-warning-text)]" : "text-[var(--core-color-text-muted)]"}`}>{action.eyebrow}</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <div className="px-5 py-10 text-center">
              <p className="text-sm font-medium">{nextStep ? "Your day will fill up from your records" : "You are clear for now"}</p>
              <p className="mx-auto mt-1 max-w-sm text-sm leading-6 text-[var(--core-color-text-secondary)]">{nextStep ? "Follow-ups, deadlines, approvals and unpaid balances appear here on their own." : "New follow-ups, deadlines and unpaid balances will appear here."}</p>
              {nextStep && <button type="button" onClick={() => onCreate(nextStep.target)} className="fos-primary-button mt-4">{nextStep.title}</button>}
            </div>
          )}
        </section>

        <div className="space-y-5">
          {completedSteps < setupSteps.length && (
            <section className="fos-card px-5 py-4" aria-labelledby="getting-started">
              <div className="flex items-baseline justify-between gap-3">
                <h2 id="getting-started" className="text-sm">Getting started</h2>
                <span className="text-xs text-[var(--core-color-text-secondary)]">{completedSteps} of {setupSteps.length}</span>
              </div>
              <div role="progressbar" aria-label="Getting started progress" aria-valuemin={0} aria-valuemax={setupSteps.length} aria-valuenow={completedSteps} className="mt-3 h-1 overflow-hidden rounded-full bg-[var(--core-color-surface-muted)]">
                <div className="h-full rounded-full bg-[var(--core-color-accent)]" style={{ width: `${(completedSteps / setupSteps.length) * 100}%` }} />
              </div>
              <ol className="mt-3 space-y-0.5">
                {setupSteps.map((step) => (
                  <li key={step.title}>
                    <button type="button" onClick={() => step.done || !step.canCreate ? onOpen(step.target) : onCreate(step.target)} className="-mx-2 flex w-[calc(100%+1rem)] items-center gap-2.5 rounded-lg px-2 py-1.5 text-left text-sm hover:bg-[var(--core-color-canvas)]">
                      <span className={step.done ? "text-[var(--core-color-accent)]" : "text-[var(--core-color-border-strong)]"}>
                        <MenuIcon size={16} path={step.done ? "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm-4-9 3 3 5.5-6" : "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z"} />
                      </span>
                      <span className={step.done ? "text-[var(--core-color-text-muted)]" : ""}>{step.title}<span className="sr-only">{step.done ? " (done)" : ""}</span></span>
                    </button>
                  </li>
                ))}
              </ol>
            </section>
          )}
          {showProjects && projects.length > 0 && (
            <section className="fos-card px-5 py-4" aria-labelledby="active-projects">
              <h2 id="active-projects" className="text-sm">Active projects</h2>
              <ul className="mt-2">
                {projects.slice(0, 5).map((project) => (
                  <li key={project.id}>
                    <button type="button" onClick={() => onOpen("Projects", project.id)} className="-mx-2 flex w-[calc(100%+1rem)] items-center justify-between gap-3 rounded-lg px-2 py-2 text-left hover:bg-[var(--core-color-canvas)]">
                      <span className="min-w-0"><span className="block truncate text-sm font-medium">{project.name}</span><span className="block truncate text-xs text-[var(--core-color-text-secondary)]">{project.client}</span></span>
                      <span className={`shrink-0 text-xs ${project.due && project.due < today ? "font-semibold text-[var(--core-color-danger-text)]" : "text-[var(--core-color-text-secondary)]"}`}>{formatDate(project.due, "No date")}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
