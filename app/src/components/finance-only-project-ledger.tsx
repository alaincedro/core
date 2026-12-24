import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from "react";
import type { Currency } from "@/lib/currencies";
import { buildFinanceOnlyProjectSummaries } from "@/lib/finance-only-workspace-summary";

type PaymentRecord = {
  id: number;
  projectId: number;
  amount: number;
  date: string;
  method: string;
  note: string;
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
  canWriteFinance: boolean;
  onOpenExpenses?: () => void;
  setProjectFinancials: Dispatch<SetStateAction<Array<{ id: number; value: number; paid: number; paymentDue?: string }>>>;
  setPaymentRecords: Dispatch<SetStateAction<PaymentRecord[]>>;
  onNotice?: (message: string) => void;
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
  canWriteFinance,
  onOpenExpenses,
  setProjectFinancials,
  setPaymentRecords,
  onNotice,
}: Props) {
  const [paymentDrafts, setPaymentDrafts] = useState<Record<number, { amount: string; date: string; method: string; note: string }>>({});
  const [financeDrafts, setFinanceDrafts] = useState<Record<number, { baseValue: string; paymentDue: string }>>({});
  const projects = buildFinanceOnlyProjectSummaries(projectFinancials, approvedScopeChangeFeeTotals, timeEntryCostSummaries);
  const financePaymentLockRef = useRef(false);
  useEffect(() => { financePaymentLockRef.current = false; }, [projectFinancials, paymentRecords]);
  const updateFinanceProject = (projectId: number, finance: { baseValue: number; paymentDue: string }) => {
    if (!canWriteFinance) return false;
    const project = projects.find((item) => item.id === projectId);
    if (!project) return false;
    const minimumBaseValue = Math.max(0, project.paid - project.approvedScopeChangeFees);
    if (!Number.isFinite(finance.baseValue) || finance.baseValue < minimumBaseValue ||
      (finance.paymentDue !== "" && !Number.isFinite(Date.parse(finance.paymentDue)))) return false;
    setProjectFinancials((items) => items.map((item) => item.id === projectId
      ? { ...item, value: finance.baseValue, paymentDue: finance.paymentDue || undefined }
      : item));
    onNotice?.("Financial details updated for restricted project #" + projectId + ".");
    return true;
  };
  const recordFinancePayment = (projectId: number, payment: { amount: number; date: string; method: string; note: string }) => {
    if (!canWriteFinance || financePaymentLockRef.current) return false;
    const project = projects.find((item) => item.id === projectId);
    if (!project || !Number.isFinite(payment.amount) || payment.amount <= 0 || payment.amount > project.outstanding ||
      !payment.date || !Number.isFinite(Date.parse(payment.date)) || !payment.method.trim() || payment.note.length > 300) return false;
    financePaymentLockRef.current = true;
    setProjectFinancials((items) => items.map((item) => item.id === projectId
      ? { ...item, paid: item.paid + payment.amount }
      : item));
    setPaymentRecords((items) => [...items, { id: Date.now(), projectId, ...payment, note: payment.note.trim() }]);
    onNotice?.(formatMoney(payment.amount, currency) + " payment recorded for restricted project #" + projectId + ".");
    return true;
  };
  const totalValue = projects.reduce((total, project) => total + project.value, 0);
  const collected = projects.reduce((total, project) => total + project.paid, 0);
  const outstanding = Math.max(0, totalValue - collected);

  return (
    <section className="rounded-2xl border border-[var(--core-color-border-default)] bg-white p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div><h2 className="text-lg font-semibold">{title}</h2><p className="mt-1 text-xs text-[var(--core-color-text-secondary)]">{description}</p></div>
        <span className="text-xs text-[var(--core-color-text-secondary)]">{projects.length} financial records</span>
      </div>
      {!canWriteFinance && <p className="mt-3 rounded-lg bg-[var(--core-color-canvas)] p-3 text-xs text-[var(--core-color-text-secondary)]">Your Finance access is read-only. Ask an owner or admin if you need to edit.</p>}
      {showSummary && <div className="mt-4 grid gap-3 sm:grid-cols-3">
        {[
          ["Project value", totalValue],
          ["Collected", collected],
          ["Outstanding", outstanding],
        ].map(([label, value]) => <div key={String(label)} className="rounded-xl bg-[var(--core-color-canvas)] p-3">
          <p className="text-xs text-[var(--core-color-text-secondary)]">{label}</p><p className="mt-2 text-lg font-semibold">{formatMoney(Number(value), currency)}</p>
        </div>)}
      </div>}
      {projects.length ? <div className="mt-4 space-y-3">
        {projects.map((project) => <article key={project.id} className="rounded-xl border border-[var(--core-color-border-default)] p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div><h3 className="text-sm font-semibold">Restricted project #{project.id}</h3><p className="mt-1 text-xs text-[var(--core-color-text-secondary)]">{project.paymentDue ? "Payment due " + project.paymentDue : "No payment due date recorded"}</p></div>
            <span className="text-sm font-semibold">{formatMoney(project.outstanding, currency)} outstanding</span>
          </div>
          <div className="mt-3 grid gap-2 text-xs sm:grid-cols-3">
            <div><span className="text-[var(--core-color-text-secondary)]">Base project value</span><p className="mt-1 font-semibold">{formatMoney(project.baseValue, currency)}</p></div>
            <div><span className="text-[var(--core-color-text-secondary)]">Approved scope fees</span><p className="mt-1 font-semibold">{formatMoney(project.approvedScopeChangeFees, currency)}</p></div>
            <div><span className="text-[var(--core-color-text-secondary)]">Total value</span><p className="mt-1 font-semibold">{formatMoney(project.value, currency)}</p></div>
            <div><span className="text-[var(--core-color-text-secondary)]">Collected</span><p className="mt-1 font-semibold">{formatMoney(project.paid, currency)}</p></div>
            <div><span className="text-[var(--core-color-text-secondary)]">Labour cost</span><p className="mt-1 font-semibold">{formatMoney(project.labourCost, currency)}</p></div>
            <div><span className="text-[var(--core-color-text-secondary)]">Outstanding</span><p className="mt-1 font-semibold">{formatMoney(project.outstanding, currency)}</p></div>
          </div>
          {canWriteFinance && (() => {
            const draft = financeDrafts[project.id] ?? { baseValue: String(project.baseValue), paymentDue: project.paymentDue };
            return <form className="mt-4 grid gap-2 border-t border-[var(--core-color-border-default)] pt-4 sm:grid-cols-2" onSubmit={(event) => {
              event.preventDefault();
              const baseValue = Number(draft.baseValue);
              const minimumBaseValue = Math.max(0, project.paid - project.approvedScopeChangeFees);
              if (!Number.isFinite(baseValue) || baseValue < minimumBaseValue ||
                (draft.paymentDue !== "" && !Number.isFinite(Date.parse(draft.paymentDue)))) return;
              const saved = updateFinanceProject(project.id, { baseValue, paymentDue: draft.paymentDue });
              if (saved) setFinanceDrafts((current) => ({ ...current, [project.id]: { ...draft, baseValue: String(baseValue) } }));
            }}>
              <label className="text-xs text-[var(--core-color-text-secondary)]">Base project value ({currency})
                <input className="mt-1 w-full rounded-lg border border-[var(--core-color-border-default)] px-3 py-2 text-sm" type="number" min="0" step="any" required value={draft.baseValue} onChange={(event) => setFinanceDrafts((current) => ({ ...current, [project.id]: { ...draft, baseValue: event.target.value } }))} />
              </label>
              <label className="text-xs text-[var(--core-color-text-secondary)]">Payment due date
                <input className="mt-1 w-full rounded-lg border border-[var(--core-color-border-default)] px-3 py-2 text-sm" type="date" value={draft.paymentDue} onChange={(event) => setFinanceDrafts((current) => ({ ...current, [project.id]: { ...draft, paymentDue: event.target.value } }))} />
              </label>
              <button type="submit" className="fos-primary-button rounded-lg px-3 py-2 text-xs font-semibold sm:col-span-2">Save financial details</button>
            </form>;
          })()}
          {canWriteFinance && project.outstanding > 0 && (() => {
            const draft = paymentDrafts[project.id] ?? { amount: "", date: localDateValue(), method: "Bank transfer", note: "" };
            return <form className="mt-4 grid gap-2 border-t border-[var(--core-color-border-default)] pt-4 sm:grid-cols-2" onSubmit={(event) => {
              event.preventDefault();
              const amount = Number(draft.amount);
              if (!Number.isFinite(amount) || amount <= 0 || amount > project.outstanding || !draft.date ||
                !Number.isFinite(Date.parse(draft.date)) || !draft.method.trim() || draft.note.length > 300) return;
              const saved = recordFinancePayment(project.id, { amount, date: draft.date, method: draft.method, note: draft.note.trim() });
              if (saved) setPaymentDrafts((current) => ({ ...current, [project.id]: { ...draft, amount: "", note: "" } }));
            }}>
              <label className="text-xs text-[var(--core-color-text-secondary)]">Amount received
                <input className="mt-1 w-full rounded-lg border border-[var(--core-color-border-default)] px-3 py-2 text-sm" type="number" min="0.01" max={project.outstanding} step="any" required value={draft.amount} onChange={(event) => setPaymentDrafts((current) => ({ ...current, [project.id]: { ...draft, amount: event.target.value } }))} />
              </label>
              <label className="text-xs text-[var(--core-color-text-secondary)]">Date received
                <input className="mt-1 w-full rounded-lg border border-[var(--core-color-border-default)] px-3 py-2 text-sm" type="date" required value={draft.date} onChange={(event) => setPaymentDrafts((current) => ({ ...current, [project.id]: { ...draft, date: event.target.value } }))} />
              </label>
              <label className="text-xs text-[var(--core-color-text-secondary)]">Payment method
                <select className="mt-1 w-full rounded-lg border border-[var(--core-color-border-default)] px-3 py-2 text-sm" value={draft.method} onChange={(event) => setPaymentDrafts((current) => ({ ...current, [project.id]: { ...draft, method: event.target.value } }))}>
                  {["Bank transfer", "Mobile Money", "Cash", "Card", "Other"].map((method) => <option key={method}>{method}</option>)}
                </select>
              </label>
              <button type="submit" className="fos-primary-button rounded-lg px-3 py-2 text-xs font-semibold sm:col-span-2">Record payment</button>
            </form>;
          })()}
        </article>)}
      </div> : <p className="mt-4 rounded-xl bg-[var(--core-color-canvas)] p-4 text-sm text-[var(--core-color-text-secondary)]">No project financial records are available.</p>}
      {paymentRecords.length > 0 && <div className="mt-5 border-t border-[var(--core-color-border-default)] pt-4">
        <h3 className="text-sm font-semibold">Recorded payments</h3>
        <div className="mt-3 space-y-2">{paymentRecords.map((payment) => <div key={payment.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-[var(--core-color-canvas)] p-3">
          <div><p className="text-xs font-semibold">Restricted project #{payment.projectId}</p><p className="mt-1 text-xs text-[var(--core-color-text-secondary)]">{payment.date} · {payment.method}{payment.note ? " · " + payment.note : ""}</p></div>
          <span className="text-sm font-semibold">{formatMoney(payment.amount, currency)}</span>
        </div>)}</div>
      </div>}
      {onOpenExpenses && <button type="button" onClick={onOpenExpenses} className="mt-5 rounded-lg border border-[var(--core-color-border-default)] px-3 py-2 text-xs font-semibold">Open expenses and payments</button>}
    </section>
  );
}
