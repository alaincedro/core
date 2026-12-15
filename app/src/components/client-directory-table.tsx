import { DataTable } from "@/components/data-table";

type ClientRow = { id: number; name: string; company: string; email: string; phone?: string };

export function ClientDirectoryTable({ clients, preferenceKey, onOpenProfile }: { clients: ClientRow[]; preferenceKey: string; onOpenProfile: (id: number) => void }) {
  return <DataTable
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
      { key: "actions", label: "Profile", getValue: () => "Open", sortable: false, searchable: false, render: (row) => <button type="button" onClick={() => onOpenProfile(row.id)} className="rounded-lg border border-[#D7E9E0] bg-[#F0F8F3] px-3 py-1.5 text-xs font-semibold text-[#176B4A]">Open profile</button> },
    ]}
  />;
}
