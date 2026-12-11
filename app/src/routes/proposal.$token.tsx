import { createFileRoute, useRouterState } from "@tanstack/react-router";
import { useEffect, useState } from "react";

type PublicProposal = {
  client: string;
  clientCompany: string;
  contactName: string;
  project: string;
  deliverables: string;
  timeline: string;
  amount: number;
  currency: string;
  terms: string;
  createdAt: string;
  organizationName: string;
  expiresAt: string;
  documentType?: "proposal" | "quotation";
  quoteNumber?: string;
  lineItems?: { description: string; quantity: number; unitPrice: number; total: number }[];
  subtotal?: number;
  discountAmount?: number;
  taxAmount?: number;
  validUntil?: string;
};

type PublicProposalResponse = {
  proposal: PublicProposal;
  status: "pending" | "accepted" | "declined";
  expiresAt: number;
};

// @ts-expect-error New file route is registered in routeTree.gen.ts during the build.
export const Route = createFileRoute("/proposal/$token")({
  component: PublicProposalPage,
});

function PublicProposalPage() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const token = pathname.split("/").filter(Boolean).pop() || "";
  const [proposal, setProposal] = useState<PublicProposal | null>(null);
  const [status, setStatus] = useState<"pending" | "accepted" | "declined" | "expired">("pending");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    fetch("/api/proposals/public?token=" + encodeURIComponent(token), { cache: "no-store" })
      .then(async (response) => {
        const payload = await response.json();
        if (!response.ok) throw new Error(payload.error || "This proposal link is unavailable.");
        if (active) {
          setProposal(payload.proposal as PublicProposal);
          setStatus(payload.status as "pending" | "accepted" | "declined");
        }
      })
      .catch((reason) => {
        if (active) {
          setError(reason instanceof Error ? reason.message : "This proposal link is unavailable.");
          setStatus("expired");
        }
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [token]);

  async function respond(response: "accepted" | "declined") {
    if (saving || status !== "pending") return;
    setSaving(true);
    setError("");
    try {
      const result = await fetch("/api/proposals/public", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, response }),
      });
      const payload = await result.json();
      if (!result.ok) throw new Error(payload.error || "Your response could not be recorded.");
      setStatus(payload.status);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Your response could not be recorded.");
    } finally {
      setSaving(false);
    }
  }

  const formattedAmount = proposal
    ? new Intl.NumberFormat(undefined, { style: "currency", currency: proposal.currency, maximumFractionDigits: ["RWF", "UGX", "TZS"].includes(proposal.currency) ? 0 : 2 }).format(proposal.amount)
    : "";

  return (
    <main className="min-h-dvh bg-[#F4F7FB] px-4 py-10 text-[#1B2A41] sm:px-6">
      <div className="mx-auto max-w-3xl">
        <a href="/" className="inline-flex items-center gap-2 text-sm font-semibold text-[#1B2A41]"><span className="grid h-8 w-8 place-items-center rounded-xl bg-[#1B2A41] text-sm font-bold text-white">C</span> Core</a>
        <section className="mt-8 rounded-3xl border border-[#DCE4EF] bg-white p-6 shadow-sm sm:p-10">
          {loading ? <div className="py-16 text-center text-sm text-[#62738B]">Loading proposal…</div> : error && !proposal ? (
            <div className="py-10"><p className="text-xs font-bold uppercase tracking-[.16em] text-[#4968E8]">PROPOSAL LINK</p><h1 className="mt-3 text-2xl font-semibold">This proposal is unavailable.</h1><p className="mt-3 text-sm leading-6 text-[#62738B]">{error}</p></div>
          ) : proposal ? (
            <>
              <p className="text-xs font-bold uppercase tracking-[.16em] text-[#4968E8]">{proposal.organizationName} · {proposal.documentType === "quotation" ? "QUOTATION" : "PROJECT PROPOSAL"}</p>
              <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">{proposal.project}</h1>
              <p className="mt-3 text-sm text-[#62738B]">Prepared for {proposal.clientCompany || proposal.client || proposal.contactName}</p>
              <div className="mt-8 rounded-2xl bg-[#F4F7FB] p-5 sm:p-6">
                <p className="text-xs font-semibold uppercase tracking-[.14em] text-[#62738B]">{proposal.documentType === "quotation" ? "Quotation total" : "Project investment"}</p>
                <p className="mt-2 text-3xl font-semibold tracking-tight">{formattedAmount}</p>
                {proposal.quoteNumber && <p className="mt-2 text-xs text-[#62738B]">{proposal.quoteNumber}</p>}
                {proposal.timeline && <p className="mt-2 text-sm text-[#62738B]">Timeline: {proposal.timeline}</p>}
                {proposal.validUntil && <p className="mt-2 text-sm text-[#62738B]">Valid until: {proposal.validUntil}</p>}
              </div>
              {proposal.documentType === "quotation" ? (
                <section className="mt-8">
                  <h2 className="text-xs font-bold uppercase tracking-[.14em] text-[#62738B]">Quoted items</h2>
                  <div className="mt-3 divide-y divide-[#E7ECF3]">
                    {(proposal.lineItems || []).map((item, index) => (
                      <div key={index} className="flex items-start justify-between gap-4 py-3 text-sm">
                        <div className="min-w-0"><p className="font-medium">{item.description}</p><p className="mt-1 text-xs text-[#62738B]">{item.quantity} × {new Intl.NumberFormat(undefined, { style: "currency", currency: proposal.currency, maximumFractionDigits: 2 }).format(item.unitPrice)}</p></div>
                        <p className="shrink-0 font-semibold">{new Intl.NumberFormat(undefined, { style: "currency", currency: proposal.currency, maximumFractionDigits: 2 }).format(item.total)}</p>
                      </div>
                    ))}
                  </div>
                  <div className="ml-auto mt-4 max-w-xs space-y-2 text-sm">
                    <div className="flex justify-between"><span className="text-[#62738B]">Subtotal</span><span>{new Intl.NumberFormat(undefined, { style: "currency", currency: proposal.currency }).format(proposal.subtotal || 0)}</span></div>
                    <div className="flex justify-between"><span className="text-[#62738B]">Discount</span><span>−{new Intl.NumberFormat(undefined, { style: "currency", currency: proposal.currency }).format(proposal.discountAmount || 0)}</span></div>
                    <div className="flex justify-between"><span className="text-[#62738B]">Tax</span><span>{new Intl.NumberFormat(undefined, { style: "currency", currency: proposal.currency }).format(proposal.taxAmount || 0)}</span></div>
                    <div className="flex justify-between border-t border-[#DCE4EF] pt-3 text-base font-bold"><span>Total</span><span>{formattedAmount}</span></div>
                  </div>
                </section>
              ) : <section className="mt-8"><h2 className="text-xs font-bold uppercase tracking-[.14em] text-[#62738B]">Scope & deliverables</h2><p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-[#40516A]">{proposal.deliverables}</p></section>}
              {proposal.terms && <section className="mt-8 border-t border-[#E7ECF3] pt-6"><h2 className="text-xs font-bold uppercase tracking-[.14em] text-[#62738B]">Terms</h2><p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-[#40516A]">{proposal.terms}</p></section>}
              <div className="mt-8 border-t border-[#E7ECF3] pt-6">
                {status === "pending" ? (
                  <>
                    <h2 className="text-lg font-semibold">Your decision</h2>
                    <p className="mt-2 text-sm leading-6 text-[#62738B]">Review the {proposal.documentType === "quotation" ? "quoted items, totals and terms" : "scope, timeline, investment and terms"} before responding. Your response will be recorded and shared with the sender.</p>
                    <div className="mt-5 flex flex-wrap gap-3">
                      <button type="button" disabled={saving} onClick={() => void respond("accepted")} className="min-h-11 rounded-xl bg-[#173B2C] px-5 text-sm font-semibold text-white disabled:opacity-50">{saving ? "Saving…" : proposal.documentType === "quotation" ? "Accept quotation" : "Accept proposal"}</button>
                      <button type="button" disabled={saving} onClick={() => void respond("declined")} className="min-h-11 rounded-xl border border-[#DCE4EF] px-5 text-sm font-semibold text-[#40516A] disabled:opacity-50">Decline proposal</button>
                    </div>
                    <p className="mt-4 text-[11px] leading-5 text-[#8793A4]">This records your {proposal.documentType === "quotation" ? "quotation" : "proposal"} decision. It is not an electronic signature, payment or tax invoice. Contact the sender if you need to discuss changes before responding.</p>
                  </>
                ) : (
                  <div className="rounded-2xl bg-[#F4F7FB] p-5">
                    <p className="text-xs font-bold uppercase tracking-[.14em] text-[#4968E8]">RESPONSE RECORDED</p>
                    <h2 className="mt-2 text-xl font-semibold">{status === "accepted" ? "You accepted this proposal." : status === "declined" ? "You declined this proposal." : "This link is no longer active."}</h2>
                    <p className="mt-2 text-sm leading-6 text-[#62738B]">{status === "accepted" ? "The sender has been notified and can begin the project setup." : status === "declined" ? "The sender has been notified of your decision." : "Contact the sender if you need an updated proposal."}</p>
                  </div>
                )}
              </div>
              {error && <p role="alert" className="mt-4 text-sm text-[#B54747]">{error}</p>}
              <p className="mt-8 text-[11px] text-[#8793A4]">Private proposal link · Expires {new Date(proposal.expiresAt).toLocaleDateString()}</p>
            </>
          ) : null}
        </section>
        <p className="mt-5 text-center text-xs text-[#8793A4]">Prepared and shared securely with Core.</p>
      </div>
    </main>
  );
}
