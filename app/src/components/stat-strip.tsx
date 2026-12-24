export type Stat = { label: string; value: string; detail?: string; target?: string };

/** One quiet row of headline numbers. Each number links to its records when it has a target. */
export function StatStrip({ stats, onOpen }: { stats: Stat[]; onOpen?: (target: string) => void }) {
  if (!stats.length) return null;
  return (
    <div className="fos-card grid grid-cols-2 overflow-hidden lg:flex">
      {stats.map((stat) => {
        const cell = "border-b border-r border-[var(--core-color-border-subtle)] px-5 py-4 text-left lg:flex-1 lg:border-b-0 lg:last:border-r-0";
        const content = <>
          <span className="block text-xs text-[var(--core-color-text-secondary)]">{stat.label}</span>
          <span className="core-numeric mt-1 block text-xl font-semibold tracking-tight">{stat.value}</span>
          {stat.detail && <span className="mt-0.5 block text-xs text-[var(--core-color-text-secondary)]">{stat.detail}</span>}
        </>;
        return stat.target && onOpen
          ? <button key={stat.label} type="button" onClick={() => onOpen(stat.target!)} className={`${cell} hover:bg-[var(--core-color-canvas)]`}>{content}</button>
          : <div key={stat.label} className={cell}>{content}</div>;
      })}
    </div>
  );
}
