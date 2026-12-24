import { DataTable } from "@/components/data-table";
import { StatusBadge } from "@/components/status-badge";
import type { Currency } from "@/lib/currencies";
import { formatDate } from "@/lib/format-date";

type Lead = { id: number; name: string; email: string; company: string; source: string; value: number; nextFollowUp: string; nextAction?: string; lastContactedAt?: string; assigneeEmail?: string; status: string };

export function LeadPipelineTable({ leads, preferenceKey, currency, formatMoney, onOpen }: { leads: Lead[]; preferenceKey: string; currency: Currency; formatMoney: (amount: number, currency: Currency) => string; onOpen: (id: number) => void }) {
  return <DataTable
    ariaLabel="Leads"
    preferenceKey={preferenceKey}
    exportFilename="leads.csv"
    searchPlaceholder="Filter leads"
    emptyMessage={leads.length ? "No leads match." : "No leads yet. Add the first enquiry you want to follow up."}
    getRowKey={(lead) => lead.id}
    rows={leads}
    onOpen={(lead) => onOpen(lead.id)}
    columns={[
      { key: "name", label: "Contact", getValue: (lead) => lead.name },
      { key: "company", label: "Company", getValue: (lead) => lead.company },
      { key: "stage", label: "Stage", getValue: (lead) => lead.status, render: (lead) => <StatusBadge status={lead.status} /> },
      { key: "value", label: `Value (${currency})`, getValue: (lead) => lead.value, render: (lead) => lead.value > 0 ? <span className="core-numeric">{formatMoney(lead.value, currency)}</span> : "—" },
      { key: "followUp", label: "Follow up", getValue: (lead) => lead.nextFollowUp, render: (lead) => formatDate(lead.nextFollowUp) },
      { key: "nextAction", label: "Next action", getValue: (lead) => lead.nextAction || "" },
      { key: "owner", label: "Owner", getValue: (lead) => lead.assigneeEmail || "Unassigned" },
    ]}
  />;
}
