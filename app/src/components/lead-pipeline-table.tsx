import type { Currency } from "@/lib/currencies";
import { DataTable } from "@/components/data-table";

type LeadRow = { id: number; name: string; company: string; email: string; source: string; value: number; followUp: string; nextAction: string; lastContacted: string; owner: string; stage: string };
type Lead = { id: number; name: string; email: string; company: string; source: string; value: number; nextFollowUp: string; nextAction?: string; lastContactedAt?: string; assigneeEmail?: string; status: string };

export function LeadPipelineTable({ leads, preferenceKey, currency, formatMoney }: { leads: Lead[]; preferenceKey: string; currency: Currency; formatMoney: (amount: number, currency: Currency) => string }) {
  const rows: LeadRow[] = leads.map((lead) => ({
    id: lead.id,
    name: lead.name,
    company: lead.company || "—",
    email: lead.email || "—",
    source: lead.source,
    value: lead.value,
    followUp: lead.nextFollowUp || "—",
    nextAction: lead.nextAction || "—",
    lastContacted: lead.lastContactedAt ? new Date(lead.lastContactedAt).toLocaleDateString() : "Not recorded",
    owner: lead.assigneeEmail || "Unassigned",
    stage: lead.status,
  }));
  return <DataTable
    ariaLabel="Lead pipeline records"
    preferenceKey={preferenceKey}
    exportFilename="leads.csv"
    searchPlaceholder="Search name, company, email, owner or stage…"
    emptyMessage={leads.length ? "No leads match your search." : "No enquiries yet. Add your first lead to start tracking opportunities and follow-ups."}
    getRowKey={(row) => row.id}
    rows={rows}
    columns={[
      { key: "name", label: "Contact", getValue: (row) => row.name },
      { key: "company", label: "Company", getValue: (row) => row.company },
      { key: "email", label: "Email", getValue: (row) => row.email },
      { key: "source", label: "Source", getValue: (row) => row.source },
      { key: "value", label: `Potential value (${currency})`, getValue: (row) => row.value, render: (row) => row.value > 0 ? formatMoney(row.value, currency) : "Not estimated" },
      { key: "followUp", label: "Next follow-up", getValue: (row) => row.followUp },
      { key: "nextAction", label: "Next action", getValue: (row) => row.nextAction },
      { key: "lastContacted", label: "Last contacted", getValue: (row) => row.lastContacted },
      { key: "owner", label: "Owner", getValue: (row) => row.owner },
      { key: "stage", label: "Stage", getValue: (row) => row.stage, render: (row) => <span className={`inline-flex rounded-full border px-2.5 py-1 text-[10px] font-semibold ${row.stage === "Won" ? "border-[#B7DCC6] bg-[var(--core-color-accent-subtle)] text-[var(--core-color-accent-hover)]" : row.stage === "Lost" ? "border-[var(--core-color-border-default)] bg-[#F5F5F3] text-[var(--core-color-text-secondary)]" : row.stage === "Proposal" ? "border-[#D8D3F0] bg-[#F5F3FC] text-[#5B4A91]" : row.stage === "Qualified" ? "border-[#E9D8B5] bg-[#FBF7EF] text-[#8A641D]" : "border-[#D8E3F2] bg-[#F3F7FC] text-[#3F5F88]"}`}>{row.stage}</span> },
    ]}
  />;
}
