import { useEffect, useId, useRef, useState } from "react";
import { menuLabel } from "@/lib/workspace-menu";

export type SearchResult = { id: string; title: string; detail: string; target: string; recordId?: number };

/** Search field in the header. Results open directly under it as you type. */
export function WorkspaceSearch({ query, onQueryChange, results, onSelect }: {
  query: string;
  onQueryChange: (query: string) => void;
  results: SearchResult[];
  onSelect: (result: SearchResult) => void;
}) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const shell = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const listId = useId();
  const showResults = open && query.trim().length > 0;

  useEffect(() => {
    const focusSearch = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        input.current?.focus();
        input.current?.select();
      }
    };
    const closeOutside = (event: PointerEvent) => {
      if (event.target instanceof Node && !shell.current?.contains(event.target)) setOpen(false);
    };
    window.addEventListener("keydown", focusSearch);
    document.addEventListener("pointerdown", closeOutside);
    return () => {
      window.removeEventListener("keydown", focusSearch);
      document.removeEventListener("pointerdown", closeOutside);
    };
  }, []);

  useEffect(() => {
    if (showResults) document.getElementById(`${listId}-${active}`)?.scrollIntoView({ block: "nearest" });
  }, [active, listId, showResults]);

  const choose = (result: SearchResult) => {
    onSelect(result);
    onQueryChange("");
    setOpen(false);
    input.current?.blur();
  };

  return (
    <div ref={shell} role="search" className="relative min-w-0 flex-1">
      <svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--core-color-text-muted)]" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><circle cx="10.8" cy="10.8" r="6.3" /><path d="m15.5 15.5 4.5 4.5" /></svg>
      <input
        ref={input}
        type="text"
        role="combobox"
        aria-label="Search this workspace"
        aria-expanded={showResults}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={showResults && results.length ? `${listId}-${active}` : undefined}
        autoComplete="off"
        placeholder="Search"
        value={query}
        onFocus={() => setOpen(true)}
        onBlur={(event) => { if (!shell.current?.contains(event.relatedTarget)) setOpen(false); }}
        onChange={(event) => { onQueryChange(event.target.value.slice(0, 120)); setActive(0); setOpen(true); }}
        onKeyDown={(event) => {
          if (event.key === "Escape") { onQueryChange(""); setOpen(false); input.current?.blur(); }
          if (!showResults || !results.length) return;
          if (event.key === "ArrowDown") { event.preventDefault(); setActive((index) => (index + 1) % results.length); }
          if (event.key === "ArrowUp") { event.preventDefault(); setActive((index) => (index - 1 + results.length) % results.length); }
          if (event.key === "Enter") { event.preventDefault(); choose(results[Math.min(active, results.length - 1)]); }
        }}
        className="fos-field min-h-9 bg-[var(--core-color-canvas)] py-1.5 pl-9 pr-12"
      />
      <kbd aria-hidden="true" className="pointer-events-none absolute right-3 top-1/2 hidden -translate-y-1/2 text-xs text-[var(--core-color-text-muted)] md:block">⌘K</kbd>
      <div
        id={listId}
        role="listbox"
        aria-label="Search results"
        hidden={!showResults}
        className="absolute inset-x-0 top-full z-40 mt-1 max-h-[60vh] overflow-y-auto rounded-xl border border-[var(--core-color-border-default)] bg-[var(--core-color-surface)] p-1 shadow-[var(--core-menu-shadow)]"
      >
        {results.map((result, index) => (
          <div
            key={result.id}
            id={`${listId}-${index}`}
            role="option"
            aria-selected={index === active}
            onPointerMove={() => setActive(index)}
            onPointerDown={(event) => event.preventDefault()}
            onClick={() => choose(result)}
            className={`flex cursor-pointer items-center gap-4 rounded-lg px-3 py-2 ${index === active ? "bg-[var(--core-color-surface-muted)]" : ""}`}
          >
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-medium">{result.title}</span>
              {result.detail && <span className="block truncate text-xs text-[var(--core-color-text-secondary)]">{result.detail}</span>}
            </span>
            <span className="shrink-0 text-xs text-[var(--core-color-text-muted)]">{menuLabel(result.target)}</span>
          </div>
        ))}
        {showResults && !results.length && <p role="status" className="px-3 py-6 text-center text-sm text-[var(--core-color-text-secondary)]">Nothing matches “{query.trim()}”.</p>}
      </div>
    </div>
  );
}
