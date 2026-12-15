import { useState, type ReactNode } from "react";
import { DataTable } from "@/components/data-table";

type ClientRow = { id: number; name: string; company: string; email: string; phone?: string };

export function ClientDirectoryTable({ clients, preferenceKey, onOpenProfile, children }: { clients: ClientRow[]; preferenceKey: string; onOpenProfile: (id: number) => void; children: ReactNode }) {
  const [view, setView] = useState<"table" | "cards">("table");
  return <>
    <div className="mb-4 inline-flex rounded-lg border border-[var(--core-color-border-default)] bg-white p-1" role="group" aria-label="Client directory view">
      <button type="button" aria-pressed={view === "table"} onClick={() => setView("table")} className={`rounded-md px-3 py-2 text-xs font-semibold ${view === "table" ? "bg-[var(--core-color-accent-subtle)] text-[var(--core-color-accent-hover)]" : "text-[var(--core-color-text-secondary)]"}`}>Table</button>
      <button type="button" aria-pressed={view === "cards"} onClick={() => setView("cards")} className={`rounded-md px-3 py-2 text-xs font-semibold ${view === "cards" ? "bg-[var(--core-color-accent-subtle)] text-[var(--core-color-accent-hover)]" : "text-[var(--core-color-text-secondary)]"}`}>Cards</button>
    </div>
    {view === "table" ? <DataTable
      ariaLabel="Client directory records"
      preferenceKey={preferenceKey}
      exportFilename="clients.csv"
      searchPlaceholder="Search name, company, email or phone…"
      emptyMessage={clients.length ? "No clients match your search." : "Your client list is empty. Add a client to keep their details ready for projects and proposals."}
      getRowKey={(row) => row.id}
      rows={clients.map((client) => ({ id: client.id, name: client.name, company: client.company || "—", email: client.email || "—", phone: client.phone || "—" }))}
      columns={[
        { key: "name", label: "Client", getValue: (row) => row.name },
        { key: "company", label: "Company", getValue: (row) => row.company },
        { key: "email", label: "Email", getValue: (row) => row.email },
        { key: "phone", label: "Phone", getValue: (row) => row.phone },
        { key: "actions", label: "Profile", getValue: () => "Open", sortable: false, searchable: false, render: (row) => <button type="button" onClick={() => onOpenProfile(row.id)} className="rounded-lg border border-[var(--core-color-border-subtle)] bg-[var(--core-color-accent-subtle)] px-3 py-1.5 text-xs font-semibold text-[var(--core-color-accent-hover)]">Open profile</button> },
      ]}
    /> : children}
  </>;
}
