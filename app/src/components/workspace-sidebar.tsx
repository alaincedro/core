import { useState } from "react";
import { BrandLogo } from "@/components/brand-logo";
import { RecordPanel } from "@/components/record-panel";
import { filterMenu, menuLabel, type MenuItem } from "@/lib/workspace-menu";

type SidebarProps = {
  section: string;
  allowedSections: readonly string[] | null;
  organizationName: string;
  accountEmail: string;
  onNavigate: (target: string) => void;
  onOpenOrganizations: () => void;
};

export function MenuIcon({ path, size = 18 }: { path: string; size?: number }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" width={size} height={size} className="shrink-0" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d={path} />
    </svg>
  );
}

function SidebarContent({ section, allowedSections, organizationName, accountEmail, onNavigate, onOpenOrganizations, collapsed = false }: SidebarProps & { collapsed?: boolean }) {
  const { groups, help } = filterMenu(allowedSections);
  const row = `flex w-full items-center gap-3 rounded-lg text-left text-sm transition-colors ${collapsed ? "h-9 justify-center" : "min-h-9 px-2.5 lg:min-h-8"}`;
  const renderItem = (item: MenuItem) => {
    const current = section === item.target;
    return (
      <button
        key={item.target}
        type="button"
        onClick={() => onNavigate(item.target)}
        aria-current={current ? "page" : undefined}
        aria-label={collapsed ? item.label : undefined}
        title={collapsed ? item.label : undefined}
        className={`${row} ${current ? "bg-[var(--core-color-accent-subtle)] font-semibold text-[var(--core-color-accent-hover)]" : "text-[var(--core-color-text-secondary)] hover:bg-[var(--core-color-surface-muted)] hover:text-[var(--core-color-text-primary)]"}`}
      >
        <MenuIcon path={item.icon} />
        {!collapsed && <span className="truncate">{item.label}</span>}
      </button>
    );
  };

  return (
    <>
      <button
        type="button"
        onClick={onOpenOrganizations}
        aria-label={`Organization: ${organizationName}. Switch or manage organizations`}
        title={collapsed ? organizationName : undefined}
        className={`${row} mb-3 shrink-0 border border-[var(--core-color-border-default)] font-semibold hover:bg-[var(--core-color-canvas)] ${collapsed ? "" : "min-h-10 lg:min-h-10"}`}
      >
        <span aria-hidden="true" className="grid h-6 w-6 shrink-0 place-items-center rounded-md bg-[var(--core-color-surface-muted)] text-xs">{organizationName.slice(0, 1).toUpperCase()}</span>
        {!collapsed && <><span className="min-w-0 flex-1 truncate">{organizationName}</span><MenuIcon size={14} path="m8 9.5 4-4 4 4M8 14.5l4 4 4-4" /></>}
      </button>
      <nav aria-label="Workspace" className="-mx-1 min-h-0 flex-1 overflow-y-auto px-1 pb-3">
        {groups.map((group) => (
          <div key={group.title} role="group" aria-label={group.title || "Home"} className="mt-3 first:mt-0">
            {group.title && !collapsed && <p className="mb-1 px-2.5 text-xs text-[var(--core-color-text-muted)]">{group.title}</p>}
            {group.items.map(renderItem)}
          </div>
        ))}
      </nav>
      <div className="shrink-0 border-t border-[var(--core-color-border-default)] pt-3">
        {help.map(renderItem)}
        <a href="/account" aria-label={`Account settings for ${accountEmail}`} title={collapsed ? accountEmail : undefined} className={`${row} mt-1 text-[var(--core-color-text-secondary)] hover:bg-[var(--core-color-surface-muted)]`}>
          <span aria-hidden="true" className="grid h-[18px] w-[18px] shrink-0 place-items-center rounded-full bg-[var(--core-color-text-primary)] text-[10px] font-semibold text-white">{accountEmail.slice(0, 1).toUpperCase()}</span>
          {!collapsed && <span className="truncate">{accountEmail}</span>}
        </a>
      </div>
    </>
  );
}

export function WorkspaceSidebar({ collapsed, onToggle, ...props }: SidebarProps & { collapsed: boolean; onToggle: () => void }) {
  return (
    <aside className={`sticky top-0 hidden h-dvh shrink-0 flex-col border-r border-[var(--core-color-border-default)] bg-[var(--core-color-surface)] py-3 lg:flex ${collapsed ? "w-16 px-3" : "w-60 px-3"}`}>
      <div className={`mb-3 flex items-center ${collapsed ? "flex-col gap-2" : "justify-between pl-2"}`}>
        <a href="/app" aria-label="Go to workspace home"><BrandLogo compact={collapsed} markSize={30} /></a>
        <button type="button" onClick={onToggle} aria-label={collapsed ? "Expand menu" : "Collapse menu"} aria-expanded={!collapsed} title={`${collapsed ? "Expand" : "Collapse"} menu (⌘\\)`} className="grid h-8 w-8 place-items-center rounded-lg text-[var(--core-color-text-muted)] hover:bg-[var(--core-color-surface-muted)]">
          <MenuIcon path="M4 5h16v14H4V5Zm5.5 0v14" />
        </button>
      </div>
      <SidebarContent {...props} collapsed={collapsed} />
    </aside>
  );
}

const MOBILE_TARGETS = ["Today", "Clients", "Projects", "Tasks"];

export function WorkspaceMobileMenu(props: SidebarProps) {
  const [open, setOpen] = useState(false);
  const shortcuts = filterMenu(props.allowedSections).groups.flatMap((group) => group.items).filter((item) => MOBILE_TARGETS.includes(item.target));
  const cell = "flex min-h-14 flex-1 flex-col items-center justify-center gap-1 text-[11px] font-medium";
  const inMenu = !MOBILE_TARGETS.includes(props.section);
  const tone = (active: boolean) => active ? "text-[var(--core-color-accent)]" : "text-[var(--core-color-text-secondary)]";
  return (
    <>
      <nav aria-label="Shortcuts" className="fixed inset-x-0 bottom-0 z-30 flex border-t border-[var(--core-color-border-default)] bg-[var(--core-color-surface)] pb-[env(safe-area-inset-bottom)] lg:hidden">
        {shortcuts.map((item) => (
          <button key={item.target} type="button" onClick={() => props.onNavigate(item.target)} aria-current={props.section === item.target ? "page" : undefined} className={`${cell} ${tone(props.section === item.target)}`}>
            <MenuIcon path={item.icon} size={20} />{item.label}
          </button>
        ))}
        <button type="button" onClick={() => setOpen(true)} aria-haspopup="dialog" aria-expanded={open} className={`${cell} ${tone(inMenu)}`}>
          <MenuIcon path="M4 7h16M4 12h16M4 17h16" size={20} />{inMenu ? menuLabel(props.section) : "Menu"}
        </button>
      </nav>
      <RecordPanel open={open} onClose={() => setOpen(false)} title="Menu" side="left">
        <div className="flex min-h-full flex-col">
          <SidebarContent
            {...props}
            onNavigate={(target) => { setOpen(false); props.onNavigate(target); }}
            onOpenOrganizations={() => { setOpen(false); props.onOpenOrganizations(); }}
          />
        </div>
      </RecordPanel>
    </>
  );
}
