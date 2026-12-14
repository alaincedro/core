import { useState } from "react";
import type { Currency } from "@/lib/currencies";
import { buildFinanceOnlyProjectSummaries } from "@/lib/finance-only-workspace-summary";

type PaymentRecord = {
  id: number;
  projectId: number;
  amount: number;
  date: string;
  method: string;
  note?: string;
};

type Props = {
  title?: string;
  description?: string;
  projectFinancials: readonly { id: number; value: number; paid: number; paymentDue?: string }[];
  approvedScopeChangeFeeTotals: readonly { projectId: number; feeTotal: number }[];
  timeEntryCostSummaries: readonly { projectId: number; costAmount: number }[];
  paymentRecords: readonly PaymentRecord[];
  currency: Currency;
  showSummary?: boolean;
  onOpenExpenses?: () => void;
  onRecordPayment?: (projectId: number, payment: { amount: number; date: string; method: string; note: string }) => boolean;
  onUpdateProjectFinance?: (projectId: number, finance: { baseValue: number; paymentDue: string }) => boolean;
};

function localDateValue() {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function formatMoney(value: number, currency: Currency) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    maximumFractionDigits: currency === "RWF" || currency === "UGX" || currency === "TZS" ? 0 : 2,
  }).format(Number.isFinite(value) ? value : 0);
}

export function FinanceOnlyProjectLedger({
  title = "Project financial overview",
  description = "Delivery details are restricted. Projects are shown using safe reference IDs only.",
  projectFinancials,
  approvedScopeChangeFeeTotals,
  timeEntryCostSummaries,
  paymentRecords,
  currency,
  showSummary = false,
  onOpenExpenses,
  onRecordPayment,
  onUpdateProjectFinance,
}: Props) {
  const [paymentDrafts, setPaymentDrafts] = useState<Record<number, { amount: string; date: string; method: string; note: string }>>({});
  const [financeDrafts, setFinanceDrafts] = useState<Record<number, { baseValue: string; paymentDue: string }>>({});
  const projects = buildFinanceOnlyProjectSummaries(projectFinancials, approvedScopeChangeFeeTotals, timeEntryCostSummaries);
  const totalValue = projects.reduce((total, project) => total + project.value, 0);
  const collected = projects.reduce((total, project) => total + project.paid, 0);
  const outstanding = Math.max(0, totalValue - collected);

  return (
    <section className="rounded-2xl border border-[#E2E1DC] bg-white p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div><h2 className="text-lg font-semibold">{title}</h2><p className="mt-1 text-xs text-[#62635F]">{description}</p></div>
        <span className="text-xs text-[#62635F]">{projects.length} financial records</span>
      </div>
      {showSummary && <div className="mt-4 grid gap-3 sm:grid-cols-3">
        {[
          ["Project value", totalValue],
          ["Collected", collected],
          ["Outstanding", outstanding],
        ].map(([label, value]) => <div key={String(label)} className="rounded-xl bg-[#F8F8F6] p-3">
          <p className="text-[11px] text-[#62635F]">{label}</p><p className="mt-2 text-lg font-semibold">{formatMoney(Number(value), currency)}</p>
        </div>)}
      </div>}
      {projects.length ? <div className="mt-4 space-y-3">
        {projects.map((project) => <article key={project.id} className="rounded-xl border border-[#E7E8E3] p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div><h3 className="text-sm font-semibold">Restricted project #{project.id}</h3><p className="mt-1 text-[11px] text-[#62635F]">{project.paymentDue ? "Payment due " + project.paymentDue : "No payment due date recorded"}</p></div>
            <span className="text-sm font-semibold">{formatMoney(project.outstanding, currency)} outstanding</span>
          </div>
          <div className="mt-3 grid gap-2 text-xs sm:grid-cols-3">
            <div><span className="text-[#62635F]">Base project value</span><p className="mt-1 font-semibold">{formatMoney(project.baseValue, currency)}</p></div>
            <div><span className="text-[#62635F]">Approved scope fees</span><p className="mt-1 font-semibold">{formatMoney(project.approvedScopeChangeFees, currency)}</p></div>
            <div><span className="text-[#62635F]">Total value</span><p className="mt-1 font-semibold">{formatMoney(project.value, currency)}</p></div>
            <div><span className="text-[#62635F]">Collected</span><p className="mt-1 font-semibold">{formatMoney(project.paid, currency)}</p></div>
            <div><span className="text-[#62635F]">Labour cost</span><p className="mt-1 font-semibold">{formatMoney(project.labourCost, currency)}</p></div>
            <div><span className="text-[#62635F]">Outstanding</span><p className="mt-1 font-semibold">{formatMoney(project.outstanding, currency)}</p></div>
          </div>
          {onUpdateProjectFinance && (() => {
            const draft = financeDrafts[project.id] ?? { baseValue: String(project.baseValue), paymentDue: project.paymentDue };
            return <form className="mt-4 grid gap-2 border-t border-[#E7E8E3] pt-4 sm:grid-cols-2" onSubmit={(event) => {
              event.preventDefault();
              const baseValue = Number(draft.baseValue);
              const minimumBaseValue = Math.max(0, project.paid - project.approvedScopeChangeFees);
              if (!Number.isFinite(baseValue) || baseValue < minimumBaseValue ||
                (draft.paymentDue !== "" && !Number.isFinite(Date.parse(draft.paymentDue)))) return;
              const saved = onUpdateProjectFinance(project.id, { baseValue, paymentDue: draft.paymentDue });
              if (saved) setFinanceDrafts((current) => ({ ...current, [project.id]: { ...draft, baseValue: String(baseValue) } }));
            }}>
              <label className="text-xs text-[#62635F]">Base project value ({currency})
                <input className="mt-1 w-full rounded-lg border border-[#D9DED8] px-3 py-2 text-sm" type="number" min="0" step="any" required value={draft.baseValue} onChange={(event) => setFinanceDrafts((current) => ({ ...current, [project.id]: { ...draft, baseValue: event.target.value } }))} />
              </label>
              <label className="text-xs text-[#62635F]">Payment due date
                <input className="mt-1 w-full rounded-lg border border-[#D9DED8] px-3 py-2 text-sm" type="date" value={draft.paymentDue} onChange={(event) => setFinanceDrafts((current) => ({ ...current, [project.id]: { ...draft, paymentDue: event.target.value } }))} />
              </label>
              <button type="submit" className="fos-primary-button rounded-lg px-3 py-2 text-xs font-semibold sm:col-span-2">Save financial details</button>
            </form>;
          })()}
          {onRecordPayment && project.outstanding > 0 && (() => {
            const draft = paymentDrafts[project.id] ?? { amount: "", date: localDateValue(), method: "Bank transfer", note: "" };
            return <form className="mt-4 grid gap-2 border-t border-[#E7E8E3] pt-4 sm:grid-cols-2" onSubmit={(event) => {
              event.preventDefault();
              const amount = Number(draft.amount);
              if (!Number.isFinite(amount) || amount <= 0 || amount > project.outstanding || !draft.date ||
                !Number.isFinite(Date.parse(draft.date)) || !draft.method.trim() || draft.note.length > 300) return;
              const saved = onRecordPayment(project.id, { amount, date: draft.date, method: draft.method, note: draft.note.trim() });
              if (saved) setPaymentDrafts((current) => ({ ...current, [project.id]: { ...draft, amount: "", note: "" } }));
            }}>
              <label className="text-xs text-[#62635F]">Amount received
                <input className="mt-1 w-full rounded-lg border border-[#D9DED8] px-3 py-2 text-sm" type="number" min="0.01" max={project.outstanding} step="any" required value={draft.amount} onChange={(event) => setPaymentDrafts((current) => ({ ...current, [project.id]: { ...draft, amount: event.target.value } }))} />
              </label>
              <label className="text-xs text-[#62635F]">Date received
                <input className="mt-1 w-full rounded-lg border border-[#D9DED8] px-3 py-2 text-sm" type="date" required value={draft.date} onChange={(event) => setPaymentDrafts((current) => ({ ...current, [project.id]: { ...draft, date: event.target.value } }))} />
              </label>
              <label className="text-xs text-[#62635F]">Payment method
                <select className="mt-1 w-full rounded-lg border border-[#D9DED8] px-3 py-2 text-sm" value={draft.method} onChange={(event) => setPaymentDrafts((current) => ({ ...current, [project.id]: { ...draft, method: event.target.value } }))}>
                  {["Bank transfer", "Mobile Money", "Cash", "Card", "Other"].map((method) => <option key={method}>{method}</option>)}
                </select>
              </label>
              <button type="submit" className="fos-primary-button rounded-lg px-3 py-2 text-xs font-semibold sm:col-span-2">Record payment</button>
            </form>;
          })()}
        </article>)}
      </div> : <p className="mt-4 rounded-xl bg-[#F8F8F6] p-4 text-sm text-[#62635F]">No project financial records are available.</p>}
      {paymentRecords.length > 0 && <div className="mt-5 border-t border-[#E2E1DC] pt-4">
        <h3 className="text-sm font-semibold">Recorded payments</h3>
        <div className="mt-3 space-y-2">{paymentRecords.map((payment) => <div key={payment.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-[#F8F8F6] p-3">
          <div><p className="text-xs font-semibold">Restricted project #{payment.projectId}</p><p className="mt-1 text-[11px] text-[#62635F]">{payment.date} · {payment.method}{payment.note ? " · " + payment.note : ""}</p></div>
          <span className="text-sm font-semibold">{formatMoney(payment.amount, currency)}</span>
        </div>)}</div>
      </div>}
      {onOpenExpenses && <button type="button" onClick={onOpenExpenses} className="mt-5 rounded-lg border border-[#D9DED8] px-3 py-2 text-xs font-semibold">Open expenses and payments</button>}
    </section>
  );
}
