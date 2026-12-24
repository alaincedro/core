import { useEffect, useRef, useState } from "react";
import { MenuIcon } from "@/components/workspace-sidebar";

export type NewRecordAction = { target: string; label: string };

/** Creates the record that fits the current page, or offers a choice elsewhere. */
export function NewRecordButton({ section, actions, onCreate }: {
  section: string;
  actions: NewRecordAction[];
  onCreate: (target: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const shell = useRef<HTMLDivElement>(null);
  const direct = actions.find((action) => action.target === section);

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

  if (!actions.length) return null;
  const label = direct?.label ?? "New";
  return (
    <div ref={shell} className="relative shrink-0">
      <button
        type="button"
        className="fos-primary-button min-h-9 px-3"
        aria-label={label}
        aria-haspopup={direct ? undefined : "menu"}
        aria-expanded={direct ? undefined : open}
        onClick={() => direct ? onCreate(direct.target) : setOpen((value) => !value)}
      >
        <MenuIcon path="M12 5v14M5 12h14" size={16} />
        <span className="hidden sm:inline">{label}</span>
      </button>
      {open && !direct && (
        <div role="menu" aria-label="Create" className="absolute right-0 top-full z-40 mt-1 w-52 rounded-xl border border-[var(--core-color-border-default)] bg-[var(--core-color-surface)] p-1 shadow-[var(--core-menu-shadow)]">
          {actions.map((action) => (
            <button key={action.target} type="button" role="menuitem" onClick={() => { setOpen(false); onCreate(action.target); }} className="block w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-[var(--core-color-surface-muted)]">{action.label}</button>
          ))}
        </div>
      )}
    </div>
  );
}
