import { createFileRoute, useRouterState } from "@tanstack/react-router";
import { useEffect, useState } from "react";

type PublicForm = { name: string; websiteDomain: string; publicId: string };
type FormValues = { name: string; email: string; company: string; phone: string; message: string; consent: boolean; website: string };

export const Route = createFileRoute("/website/$publicId")({
  head: () => ({ meta: [{ title: "Contact — Core" }, { name: "description", content: "Send an enquiry to this business." }] }),
  component: WebsiteEnquiryForm,
});
function WebsiteEnquiryForm() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const publicId = pathname.split("/").filter(Boolean).pop() || "";
  const [form, setForm] = useState<PublicForm | null>(null);
  const [values, setValues] = useState<FormValues>({ name: "", email: "", company: "", phone: "", message: "", consent: false, website: "" });
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  useEffect(() => {
    let active = true;
    fetch("/api/website/form?formId=" + encodeURIComponent(publicId), { cache: "no-store" })
      .then(async (response) => { const payload = await response.json(); if (!response.ok) throw new Error(payload.error || "This form is unavailable."); if (active) setForm(payload.form); })
      .catch((reason) => { if (active) setError(reason instanceof Error ? reason.message : "This form is unavailable."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [publicId]);
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!form || submitting) return;
    setSubmitting(true); setError("");
    try {
      const sourceUrl = document.referrer || "";
      const response = await fetch("/api/website/submit", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ formId: form.publicId, ...values, sourceUrl, hostedForm: true }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Your enquiry could not be sent.");
      setSuccess(true);
      setValues({ name: "", email: "", company: "", phone: "", message: "", consent: false, website: "" });
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Your enquiry could not be sent."); }
    finally { setSubmitting(false); }
  }
  const field = "w-full rounded-xl border border-[var(--core-color-border-default)] bg-white px-3.5 py-3 text-sm text-[var(--core-color-text-primary)] outline-none transition focus:border-[var(--core-color-accent)]";
  return (
    <main className="min-h-screen bg-[var(--core-color-canvas)] p-4 text-[var(--core-color-text-primary)] sm:p-6">
      <section className="mx-auto max-w-xl rounded-2xl border border-[var(--core-color-border-default)] bg-white p-5 shadow-sm sm:p-7">
        {loading ? <p className="py-10 text-center text-sm text-[var(--core-color-text-secondary)]">Loading form…</p> : error && !form ? <div className="py-8"><h1 className="text-xl font-semibold">Form unavailable</h1><p className="mt-2 text-sm text-[var(--core-color-text-secondary)]">{error}</p></div> : success ? <div className="py-8 text-center"><div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-emerald-50 text-xl text-emerald-700">✓</div><h1 className="mt-4 text-xl font-semibold">Your enquiry has been sent.</h1><p className="mt-2 text-sm leading-6 text-[var(--core-color-text-secondary)]">Thank you. The business has received your message and can follow up with you.</p></div> : form ? <>
          <p className="text-xs font-bold uppercase tracking-[.16em] text-[var(--core-color-accent)]">CONTACT</p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight">{form.name}</h1>
          <p className="mt-2 text-sm leading-6 text-[var(--core-color-text-secondary)]">Send a message and the team will get back to you.</p>
          <form className="mt-6 space-y-3" onSubmit={(event) => void submit(event)}>
            <input className={field} required minLength={2} maxLength={120} autoComplete="name" placeholder="Your name" value={values.name} onChange={(event) => setValues((v) => ({ ...v, name: event.target.value }))} />
            <input className={field} type="email" maxLength={254} autoComplete="email" placeholder="Email address (optional)" value={values.email} onChange={(event) => setValues((v) => ({ ...v, email: event.target.value }))} />
            <input className={field} maxLength={120} autoComplete="organization" placeholder="Company (optional)" value={values.company} onChange={(event) => setValues((v) => ({ ...v, company: event.target.value }))} />
            <input className={field} maxLength={40} autoComplete="tel" placeholder="Phone (optional)" value={values.phone} onChange={(event) => setValues((v) => ({ ...v, phone: event.target.value }))} />
            <textarea className={field} required minLength={2} maxLength={3000} rows={5} placeholder="How can we help?" value={values.message} onChange={(event) => setValues((v) => ({ ...v, message: event.target.value }))} />
            <label className="flex items-start gap-2 text-xs leading-5 text-[var(--core-color-text-secondary)]"><input type="checkbox" required checked={values.consent} onChange={(event) => setValues((v) => ({ ...v, consent: event.target.checked }))} className="mt-1" />I agree that this business may use my details to respond to this enquiry.</label>
            <label aria-hidden="true" className="absolute -left-[10000px] top-auto h-px w-px overflow-hidden">Leave this field empty<input tabIndex={-1} autoComplete="off" value={values.website} onChange={(event) => setValues((v) => ({ ...v, website: event.target.value }))} /></label>
            {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
            <button type="submit" disabled={submitting} className="w-full rounded-xl bg-[var(--core-color-text-primary)] px-4 py-3.5 text-sm font-semibold text-white disabled:opacity-60">{submitting ? "Sending…" : "Send enquiry"}</button>
          </form>
        </> : null}
        <p className="mt-5 text-center text-xs text-[var(--core-color-text-muted)]">Secure enquiry form · Powered by Core</p>
      </section>
    </main>
  );
}
