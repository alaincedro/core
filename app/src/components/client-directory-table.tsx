import { DataTable } from "@/components/data-table";

type ClientRow = { id: number; name: string; company: string; email: string; phone?: string };

export function ClientDirectoryTable({ clients, preferenceKey, onOpen }: { clients: ClientRow[]; preferenceKey: string; onOpen: (id: number) => void }) {
  return <DataTable
    ariaLabel="Clients"
    preferenceKey={preferenceKey}
    exportFilename="clients.csv"
    searchPlaceholder="Filter clients"
    emptyMessage={clients.length ? "No clients match." : "No clients yet. Add someone you work with to link their proposals, projects and payments."}
    getRowKey={(client) => client.id}
    rows={clients}
    onOpen={(client) => onOpen(client.id)}
    columns={[
      { key: "name", label: "Client", getValue: (client) => client.name },
      { key: "company", label: "Company", getValue: (client) => client.company },
      { key: "email", label: "Email", getValue: (client) => client.email },
      { key: "phone", label: "Phone", getValue: (client) => client.phone || "" },
    ]}
  />;
}
