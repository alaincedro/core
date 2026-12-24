import { createFileRoute } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { BrandLogo } from "@/components/brand-logo";

export const Route = createFileRoute("/accept-account-invitation")({
  head: () => ({ meta: [{ title: "Accept invitation — Core" }, { name: "robots", content: "noindex,nofollow" }] }),
  component: AcceptAccountInvitation,
});

function AcceptAccountInvitation() {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState("Create your password to activate your private Core account.");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (password !== confirmPassword) { setError("Your passwords do not match."); return; }
    setBusy(true); setError(""); setMessage("Creating your account…");
    try {
      const token = new URLSearchParams(window.location.search).get("token") || "";
      const response = await fetch("/api/auth/accept-account-invitation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "This invitation could not be accepted.");
      window.location.replace("/app");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "This invitation could not be accepted.");
      setMessage("");
    } finally { setBusy(false); }
  }

  return (
    <main className="min-h-dvh bg-[var(--core-color-canvas)] px-5 py-12 text-[var(--core-color-text-primary)]">
      <div className="mx-auto max-w-lg">
        <a href="/" aria-label="Core home"><BrandLogo markSize={38} /></a>
        <section className="fos-card mt-12 rounded-3xl p-7 sm:p-9">
          <p className="text-xs font-bold uppercase tracking-[.16em] text-[var(--core-color-accent)]">Private invitation</p>
          <h1 className="mt-4 text-3xl font-semibold tracking-tight">Create your Core account</h1>
          <p className="mt-3 text-sm leading-6 text-[var(--core-color-text-secondary)]">Your invitation is tied to the email address it was sent to. Create a strong password to activate your account and personal workspace.</p>
          <form onSubmit={submit} className="mt-7 space-y-4">
            <label className="block text-xs font-semibold text-[var(--core-color-text-secondary)]">Password
              <input required type="password" autoComplete="new-password" minLength={14} maxLength={128} value={password} onChange={(event) => setPassword(event.target.value)} className="fos-field mt-2" />
            </label>
            <label className="block text-xs font-semibold text-[var(--core-color-text-secondary)]">Confirm password
              <input required type="password" autoComplete="new-password" minLength={14} maxLength={128} value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} className="fos-field mt-2" />
            </label>
            <p className="text-xs leading-5 text-[var(--core-color-text-secondary)]">Use a memorable passphrase of at least 14 characters. Never reuse a password from another service.</p>
            <button disabled={busy || password.length < 14 || password !== confirmPassword} className="fos-primary-button w-full rounded-full px-5 py-3 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-45">{busy ? "Creating account…" : "Accept invitation & continue"}</button>
          </form>
          {error && <p role="alert" className="mt-5 rounded-xl bg-[var(--core-color-danger-bg)] p-3 text-sm text-[var(--core-color-danger-text)]">{error}</p>}
          {message && <p role="status" className="mt-5 rounded-xl bg-[var(--core-color-canvas)] p-3 text-sm text-[var(--core-color-text-secondary)]">{message}</p>}
          <p className="mt-6 text-xs leading-5 text-[var(--core-color-text-muted)]">Invitations expire after seven days and can only be used once.</p>
        </section>
      </div>
    </main>
  );
}
