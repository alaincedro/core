import { useEffect, useRef, useState } from "react";
import { MenuIcon } from "@/components/workspace-sidebar";
import { formatDate } from "@/lib/format-date";

export type WorkspaceNotification = { id: string; category: string; title: string; detail: string; target: string; date: string };
const CATEGORIES = ["Tasks", "Sales", "Projects", "Finance", "Proposals"];

export function WorkspaceNotifications({ items, readIds, mutedCategories, onRead, onMutedChange, onOpen }: {
  items: WorkspaceNotification[];
  readIds: string[];
  mutedCategories: string[];
  onRead: (ids: string[]) => void;
  onMutedChange: (categories: string[]) => void;
  onOpen: (target: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const shell = useRef<HTMLDivElement>(null);
  const unread = items.filter((item) => !readIds.includes(item.id));

  useEffect(() => {
    if (!open) return;
    const closeOutside = (event: PointerEvent) => {
      if (event.target instanceof Node && !shell.current?.contains(event.target)) setOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === "Escape") setOpen(false); };
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [open]);

  return (
    <div ref={shell} className="shrink-0 sm:relative">
      <button type="button" onClick={() => setOpen((value) => !value)} aria-label={`Notifications, ${unread.length} unread`} aria-expanded={open} className="relative grid h-9 w-9 place-items-center rounded-lg text-[var(--core-color-text-secondary)] hover:bg-[var(--core-color-surface-muted)]">
        <MenuIcon path="M18 9a6 6 0 0 0-12 0c0 6-2.5 7-2.5 8h17c0-1-2.5-2-2.5-8ZM10 20.5h4" size={20} />
        {unread.length > 0 && <span aria-hidden="true" className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full border-2 border-[var(--core-color-surface)] bg-[var(--core-color-danger-text)] box-content" />}
      </button>
      {open && (
        <section role="dialog" aria-label="Notifications" className="absolute inset-x-3 top-full z-40 mt-1 rounded-xl border border-[var(--core-color-border-default)] bg-[var(--core-color-surface)] shadow-[var(--core-menu-shadow)] sm:inset-x-auto sm:right-0 sm:w-96">
          <div className="flex items-center justify-between gap-3 px-4 py-3">
            <h2 className="text-sm">Notifications</h2>
            {unread.length > 0 && <button type="button" onClick={() => onRead(unread.map((item) => item.id))} className="text-xs font-semibold text-[var(--core-color-accent)]">Mark all as read</button>}
          </div>
          <div className="max-h-[52vh] overflow-y-auto border-y border-[var(--core-color-border-default)] p-1">
            {items.slice(0, 30).map((item) => {
              const isUnread = !readIds.includes(item.id);
              return (
                <button key={item.id} type="button" onClick={() => { onRead([item.id]); setOpen(false); onOpen(item.target); }} className="flex w-full gap-3 rounded-lg px-3 py-2.5 text-left hover:bg-[var(--core-color-surface-muted)]">
                  <span aria-hidden="true" className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${isUnread ? "bg-[var(--core-color-accent)]" : "bg-transparent"}`} />
                  <span className="min-w-0 flex-1">
                    <span className={`block text-sm ${isUnread ? "font-semibold" : ""}`}>{item.title}</span>
                    <span className="block truncate text-xs leading-5 text-[var(--core-color-text-secondary)]">{item.detail}</span>
                  </span>
                  <span className="shrink-0 text-xs text-[var(--core-color-text-muted)]">{formatDate(item.date, "")}</span>
                </button>
              );
            })}
            {!items.length && <p className="px-4 py-8 text-center text-sm text-[var(--core-color-text-secondary)]">You are all caught up.</p>}
          </div>
          <details className="px-4 py-3">
            <summary className="text-xs font-semibold text-[var(--core-color-text-secondary)]">Choose what appears here</summary>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {CATEGORIES.map((category) => (
                <label key={category} className="flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={!mutedCategories.includes(category)} onChange={(event) => onMutedChange(event.target.checked ? mutedCategories.filter((item) => item !== category) : [...mutedCategories, category])} />
                  {category}
                </label>
              ))}
            </div>
          </details>
        </section>
      )}
    </div>
  );
}
