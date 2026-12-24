import { useEffect, useId, useRef, type ReactNode } from "react";

/**
 * Side panel for creating or reading one record. It uses the browser's own
 * modal <dialog>, which traps focus, closes on Escape and returns focus.
 */
export function RecordPanel({ open, onClose, title, description, message, wide = false, side = "right", children }: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  message?: string;
  wide?: boolean;
  side?: "right" | "left";
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      className="core-panel"
      data-wide={wide || undefined}
      data-side={side}
      aria-labelledby={titleId}
      onCancel={(event) => { event.preventDefault(); onClose(); }}
      onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}
    >
      {open && <>
        <header className="flex items-start justify-between gap-4 border-b border-[var(--core-color-border-default)] px-5 py-4">
          <div className="min-w-0">
            <h2 id={titleId} className="truncate text-base">{title}</h2>
            {description && <p className="mt-1 text-sm leading-5 text-[var(--core-color-text-secondary)]">{description}</p>}
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="-mr-2 grid h-9 w-9 shrink-0 place-items-center rounded-lg text-[var(--core-color-text-secondary)] hover:bg-[var(--core-color-surface-muted)]">
            <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="m6 6 12 12M18 6 6 18" /></svg>
          </button>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5">{children}</div>
        {message && <p role="status" className="border-t border-[var(--core-color-warning-border)] bg-[var(--core-color-warning-bg)] px-5 py-3 text-sm text-[var(--core-color-warning-text)]">{message}</p>}
      </>}
    </dialog>
  );
}
