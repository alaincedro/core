const TONES: Record<string, string> = {
  good: "bg-[var(--core-color-success-bg)] text-[var(--core-color-accent-hover)]",
  warning: "bg-[var(--core-color-warning-bg)] text-[var(--core-color-warning-text)]",
  danger: "bg-[var(--core-color-danger-bg)] text-[var(--core-color-danger-text)]",
  neutral: "bg-[var(--core-color-surface-muted)] text-[var(--core-color-text-secondary)]",
};

const STATUS_TONE: Record<string, keyof typeof TONES> = {
  Won: "good", Accepted: "good", Approved: "good", Completed: "good", "In progress": "good", Active: "good", Paid: "good",
  Proposal: "warning", Sent: "warning", Proposed: "warning", "Proposal sent": "warning", High: "warning",
  Urgent: "danger", Overdue: "danger",
};

export function StatusBadge({ status }: { status: string }) {
  return <span className={`inline-flex whitespace-nowrap rounded-md px-2 py-0.5 text-xs font-medium ${TONES[STATUS_TONE[status] ?? "neutral"]}`}>{status}</span>;
}
