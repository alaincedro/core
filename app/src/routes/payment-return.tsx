import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { BrandLogo } from "@/components/brand-logo";

type PaymentStatus = {
  status: "pending" | "paid" | "failed" | "reversed";
  orderPaymentStatus: "unpaid" | "confirmed";
  amount: number;
  currency: string;
  reference: string;
};

export const Route = createFileRoute("/payment-return")({
  head: () => ({
    meta: [
      { title: "Payment status | Core" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: CustomerPaymentReturnPage,
});

function CustomerPaymentReturnPage() {
  const [payment, setPayment] = useState<PaymentStatus | null>(null);
  const [message, setMessage] = useState("Checking the payment status…");

  useEffect(() => {
    let active = true;
    const txRef = new URLSearchParams(window.location.search).get("tx_ref") || "";
    if (!/^core_[a-f0-9]{32}$/.test(txRef)) {
      setMessage("We could not identify this payment session. Contact the business that issued the order.");
      return () => { active = false; };
    }

    const check = async () => {
      try {
        const response = await fetch(`/api/customer-payments/status?tx_ref=${encodeURIComponent(txRef)}`, {
          cache: "no-store",
        });
        const result = await response.json() as { payment?: PaymentStatus; error?: string };
        if (!active) return;
        if (!response.ok || !result.payment) {
          setMessage(result.error || "Payment status is temporarily unavailable.");
          return;
        }
        setPayment(result.payment);
        if (result.payment.status === "paid" && result.payment.orderPaymentStatus === "confirmed") {
          setMessage("Payment confirmed. The business can now continue with your order.");
        } else if (result.payment.status === "failed") {
          setMessage("This payment attempt was not completed. Contact the business if you need another payment link.");
        } else if (result.payment.status === "reversed") {
          setMessage("This payment was reversed. Contact the business for assistance.");
        } else {
          setMessage("Your payment is still awaiting provider confirmation. Do not pay again while this status is pending.");
        }
      } catch {
        if (active) setMessage("Payment status is temporarily unavailable. Please check again shortly.");
      }
    };
    void check();
    return () => { active = false; };
  }, []);

  return (
    <main className="min-h-dvh bg-[var(--core-color-canvas)] px-5 py-16 text-[var(--core-color-text-primary)]">
      <div className="mx-auto flex min-h-[65vh] max-w-xl flex-col items-center justify-center text-center">
        <a href="/" aria-label="Core home"><BrandLogo markSize={40} /></a>
        <h1 className="mt-9 text-3xl font-semibold tracking-tight">Payment status</h1>
        <p className="mt-4 max-w-md text-sm leading-7 text-[var(--core-color-text-secondary)]" aria-live="polite">{message}</p>
        {payment && (
          <div className="mt-7 w-full rounded-2xl border border-[var(--core-color-border-default)] bg-white p-5 text-left">
            <div className="flex items-center justify-between gap-4 text-sm">
              <span className="text-[var(--core-color-text-secondary)]">Amount</span>
              <strong>{new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 }).format(payment.amount)} {payment.currency}</strong>
            </div>
            <div className="mt-3 flex items-center justify-between gap-4 text-sm">
              <span className="text-[var(--core-color-text-secondary)]">Status</span>
              <strong className="capitalize">{payment.status}</strong>
            </div>
            <p className="mt-3 break-all text-xs text-[var(--core-color-text-muted)]">Reference: {payment.reference}</p>
          </div>
        )}
        <a href="/" className="fos-secondary-button mt-8 rounded-xl px-5 py-3 text-sm">Return to Core</a>
        <p className="mt-8 max-w-sm text-xs leading-5 text-[var(--core-color-text-muted)]">
          This page reads payment status from CORE's records. A provider redirect alone never confirms payment.
        </p>
      </div>
    </main>
  );
}
