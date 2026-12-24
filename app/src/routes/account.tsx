import { createFileRoute } from "@tanstack/react-router";
import { BrandLogo } from "@/components/brand-logo";
import { formatDate } from "@/lib/format-date";
import { useEffect, useState, type FormEvent } from "react";

type Account = { id: string; email: string; plan: string };
type SystemStatus = {
  accountRegistrationEnabled?: boolean;
  publicAccountCreationEnabled?: boolean;
  emailVerificationRequired?: boolean;
  invitationOnlyAccountCreationEnabled?: boolean;
  passwordLoginEnabled?: boolean;
  passwordResetEnabled?: boolean;
  cloudWorkspaceEnabled?: boolean;
  billingEnabled?: boolean;
  monthlyPlanEnabled?: boolean;
  yearlyPlanEnabled?: boolean;
  proMonthlyPrice?: string | null;
  proYearlyPrice?: string | null;
  proEntitlementsReady?: boolean;
};
type SubscriptionInfo = { status: string; current_period_end: string | null; updated_at: string };

export const Route = createFileRoute("/account")({
  head: () => ({
    meta: [
      { title: "Account — CORE" },
      {
        name: "description",
        content: "Sign in to CORE or manage your account and plan.",
      },
    ],
  }),
  component: AccountPage,
});

function AccountPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [authMode, setAuthMode] = useState<"login" | "register" | "reset-request" | "reset">("login");
  const [resetToken, setResetToken] = useState("");
  const [account, setAccount] = useState<Account | null>(null);
  const [status, setStatus] = useState<SystemStatus>({});
  const [subscription, setSubscription] = useState<SubscriptionInfo | null>(null);
  const [message, setMessage] = useState("");
  const [checking, setChecking] = useState(true);
  const [busy, setBusy] = useState(false);
  const [verificationNotice, setVerificationNotice] = useState(false);
  async function continueAfterAuth() {
    const requested = new URLSearchParams(window.location.search).get("next");
    const safeRequested = requested && requested.startsWith("/") && !requested.startsWith("//") && !requested.includes("\\") ? requested : null;
    window.location.replace(safeRequested || "/app");
  }

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams(window.location.search);
    if (params.get("mode") === "register") setAuthMode("register");
    const magic = params.get("magic");
    const verify = params.get("verify");
    const reset = params.get("reset");
    if (reset) { setResetToken(reset); setAuthMode("reset"); }
    async function initialize() {
      try {
        const [statusResponse, accountResponse] = await Promise.all([
          fetch("/api/system/status", { cache: "no-store" }),
          fetch("/api/auth/me", { cache: "no-store" }),
        ]);
        if (statusResponse.ok && active) setStatus(await statusResponse.json());
        if (accountResponse.ok) {
          const payload = await accountResponse.json();
          if (active && payload.user) {
            setAccount(payload.user);
            const billingResponse = await fetch("/api/billing/status", { cache: "no-store" });
            if (billingResponse.ok) {
              const billing = await billingResponse.json();
              if (active) {
                setSubscription(billing.subscription || null);
                // Billing status may process a queued, verified Paddle webhook.
                // Refresh the visible account plan from that authoritative response.
                if (typeof billing.plan === "string") {
                  setAccount((current) => current ? { ...current, plan: billing.plan } : current);
                }
              }
            }
          }
        }
      } catch {
        // The page shows that sign-in is unavailable and offers to try again.
      }
      if (verify) {
        setBusy(true);
        try {
          const response = await fetch("/api/auth/verify-email", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token: verify }) });
          const payload = await response.json();
          if (!response.ok) throw new Error(payload.error || "This verification link is invalid or expired.");
          await continueAfterAuth();
          return;
        } catch (error) {
          if (active) setMessage(error instanceof Error ? error.message : "Could not verify your email.");
        } finally { if (active) setBusy(false); }
      } else if (magic) {
        setBusy(true);
        try {
          const response = await fetch("/api/auth/consume-link", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ token: magic }),
          });
          const payload = await response.json();
          if (!response.ok)
            throw new Error(payload.error || "This sign-in link is invalid or expired.");
          await continueAfterAuth();
          return;
        } catch (error) {
          if (active)
            setMessage(
              error instanceof Error ? error.message : "Could not verify this sign-in link.",
            );
        } finally {
          if (active) setBusy(false);
        }
      }
      if (active) setChecking(false);
    }
    void initialize();
    return () => {
      active = false;
    };
  }, []);

  async function submitPasswordAuth(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (authMode === "register" && password !== confirmPassword) {
      setMessage("Your passwords do not match.");
      return;
    }
    setBusy(true);
    setMessage("");
    try {
      const endpoint = authMode === "register" ? "/api/auth/register" : "/api/auth/login";
      const response = await fetch(endpoint, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: email.trim().toLowerCase(), password }) });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Account access is unavailable.");
      if (authMode === "register" && payload.verificationRequired) {
        setPassword("");
        setConfirmPassword("");
        setAuthMode("login");
        setMessage("");
        setVerificationNotice(true);
        return;
      }
      await continueAfterAuth();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Account access is temporarily unavailable.");
    } finally { setBusy(false); }
  }

  async function requestPasswordReset(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setMessage("");
    try {
      const response = await fetch("/api/auth/password-reset-request", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: email.trim().toLowerCase() }) });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Could not request password recovery.");
      setMessage(payload.message || "Check your inbox for recovery instructions.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Password recovery is unavailable."); }
    finally { setBusy(false); }
  }

  async function saveNewPassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (password !== confirmPassword) { setMessage("Your passwords do not match."); return; }
    setBusy(true); setMessage("");
    try {
      const response = await fetch("/api/auth/password-reset", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token: resetToken, password }) });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Could not update your password.");
      const requested = new URLSearchParams(window.location.search).get("next");
      const safeRequested = requested && requested.startsWith("/") && !requested.startsWith("//") && !requested.includes("\\") ? requested : null;
      window.location.replace(safeRequested || "/app");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Password reset is unavailable."); }
    finally { setBusy(false); }
  }

  async function startCheckout(interval: "monthly" | "yearly") {
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/billing/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ interval }),
      });
      const payload = await response.json();
      if (!response.ok || typeof payload.checkoutUrl !== "string")
        throw new Error(payload.error || "Checkout is not available yet.");
      window.location.assign(payload.checkoutUrl);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not start checkout.");
      setBusy(false);
    }
  }

  async function openBillingPortal() {
    setBusy(true);
    try {
      const response = await fetch("/api/billing/portal", { method: "POST" });
      const payload = await response.json();
      if (!response.ok || typeof payload.portalUrl !== "string")
        throw new Error(payload.error || "Billing management is unavailable.");
      window.location.assign(payload.portalUrl);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not open billing management.");
      setBusy(false);
    }
  }

  async function signOut() {
    setBusy(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      setAccount(null);
      setMessage("You have been signed out.");
    } finally {
      setBusy(false);
    }
  }

  const linkButton = "text-sm font-semibold text-[var(--core-color-accent)] hover:underline";
  const label = "block text-sm font-medium";
  const secondary = "text-sm leading-6 text-[var(--core-color-text-secondary)]";
  const switchMode = (mode: typeof authMode) => { setAuthMode(mode); setMessage(""); setPassword(""); setConfirmPassword(""); };
  const upgrades = [
    ...(status.monthlyPlanEnabled ? [{ interval: "monthly" as const, label: "Monthly", price: status.proMonthlyPrice }] : []),
    ...(status.yearlyPlanEnabled ? [{ interval: "yearly" as const, label: "Yearly", price: status.proYearlyPrice }] : []),
  ];
  const newPasswordFields = (
    <>
      <label className={label}>{authMode === "reset" ? "New password" : "Password"}
        <input required type="password" autoComplete="new-password" minLength={14} maxLength={128} value={password} onChange={(event) => setPassword(event.target.value)} aria-describedby="password-help" className="fos-field mt-1.5" />
      </label>
      <p id="password-help" className="text-xs text-[var(--core-color-text-secondary)]">At least 14 characters. Four unrelated words work well.</p>
      <label className={label}>Confirm password
        <input required type="password" autoComplete="new-password" minLength={14} maxLength={128} value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} className="fos-field mt-1.5" />
      </label>
    </>
  );
  const emailField = (
    <label className={label}>Email
      <input required type="email" autoComplete="email" maxLength={254} value={email} onChange={(event) => setEmail(event.target.value)} className="fos-field mt-1.5" />
    </label>
  );

  let title = "Sign in to CORE";
  let content = <p className={`mt-3 ${secondary}`}>Checking your account…</p>;
  if (account) {
    title = "Your account";
    content = (
      <>
        <dl className="mt-5 divide-y divide-[var(--core-color-border-subtle)] text-sm">
          <div className="flex justify-between gap-4 py-3"><dt className="text-[var(--core-color-text-secondary)]">Email</dt><dd className="break-all text-right font-medium">{account.email}</dd></div>
          <div className="flex justify-between gap-4 py-3"><dt className="text-[var(--core-color-text-secondary)]">Plan</dt><dd className="font-medium">{account.plan === "pro" ? "Pro" : account.plan === "demo" ? "Demo" : "Free"}</dd></div>
          {subscription && <div className="flex justify-between gap-4 py-3"><dt className="text-[var(--core-color-text-secondary)]">Subscription</dt><dd className="font-medium capitalize">{subscription.status.replaceAll("_", " ")}</dd></div>}
          {subscription?.current_period_end && Number.isFinite(Date.parse(subscription.current_period_end)) && <div className="flex justify-between gap-4 py-3"><dt className="text-[var(--core-color-text-secondary)]">Billing period ends</dt><dd className="font-medium">{formatDate(subscription.current_period_end)}</dd></div>}
        </dl>
        <a href="/app" className="fos-primary-button mt-5 w-full">Open workspace</a>
        <div className="mt-3 flex gap-2">
          {subscription && <button type="button" onClick={openBillingPortal} disabled={busy} className="fos-secondary-button flex-1">Manage billing</button>}
          <button type="button" onClick={signOut} disabled={busy} className="fos-secondary-button flex-1">Sign out</button>
        </div>
        {account.plan !== "pro" && upgrades.length > 0 && (
          <section className="mt-6 border-t border-[var(--core-color-border-subtle)] pt-5">
            <h2 className="text-base">Upgrade to Pro</h2>
            <div className="mt-3 flex gap-2">
              {upgrades.map((plan) => <button key={plan.interval} type="button" onClick={() => startCheckout(plan.interval)} disabled={busy} className="fos-secondary-button flex-1">{plan.label}{plan.price ? ` · ${plan.price}` : ""}</button>)}
            </div>
          </section>
        )}
      </>
    );
  } else if (checking) {
    title = "Opening CORE…";
  } else if (!status.passwordLoginEnabled) {
    title = "Sign-in is unavailable right now";
    content = <><p className={`mt-3 ${secondary}`}>Please try again in a few minutes. Your saved work is not affected.</p><button type="button" onClick={() => window.location.reload()} className="fos-primary-button mt-5 w-full">Try again</button></>;
  } else if (verificationNotice) {
    title = "Check your email";
    content = (
      <>
        <p className={`mt-3 ${secondary}`}>We sent a verification link to <strong className="break-all text-[var(--core-color-text-primary)]">{email.trim().toLowerCase()}</strong>. Open it to activate your account. If it is not in your inbox, check your spam folder.</p>
        <button type="button" onClick={() => { setVerificationNotice(false); switchMode("login"); }} className="fos-secondary-button mt-5 w-full">Back to sign in</button>
      </>
    );
  } else if (authMode === "reset") {
    title = "Choose a new password";
    content = <form onSubmit={saveNewPassword} className="mt-6 space-y-4">{newPasswordFields}<button disabled={busy} className="fos-primary-button w-full">{busy ? "Saving…" : "Save password"}</button></form>;
  } else if (authMode === "reset-request") {
    title = "Reset your password";
    content = (
      <form onSubmit={requestPasswordReset} className="mt-6 space-y-4">
        {emailField}
        <button disabled={busy} className="fos-primary-button w-full">{busy ? "Sending…" : "Email me a reset link"}</button>
        <button type="button" onClick={() => switchMode("login")} className={linkButton}>Back to sign in</button>
      </form>
    );
  } else if (authMode === "register") {
    title = "Create your account";
    content = (
      <form onSubmit={submitPasswordAuth} className="mt-6 space-y-4">
        {status.accountRegistrationEnabled
          ? <>{emailField}{newPasswordFields}<button disabled={busy} className="fos-primary-button w-full">{busy ? "Creating…" : "Create account"}</button></>
          : <p className={secondary}>New accounts are paused right now. Please try again later.</p>}
        <p className={secondary}>Already have an account? <button type="button" onClick={() => switchMode("login")} className={linkButton}>Sign in</button></p>
      </form>
    );
  } else {
    content = (
      <form onSubmit={submitPasswordAuth} className="mt-6 space-y-4">
        {emailField}
        <div>
          <label className={label}>Password
            <input required type="password" autoComplete="current-password" maxLength={128} value={password} onChange={(event) => setPassword(event.target.value)} className="fos-field mt-1.5" />
          </label>
          {status.passwordResetEnabled && <button type="button" onClick={() => switchMode("reset-request")} className={`mt-2 ${linkButton}`}>Forgot password?</button>}
        </div>
        <button disabled={busy} className="fos-primary-button w-full">{busy ? "Signing in…" : "Sign in"}</button>
        {status.accountRegistrationEnabled && <p className={secondary}>New to CORE? <button type="button" onClick={() => switchMode("register")} className={linkButton}>Create an account</button></p>}
      </form>
    );
  }

  return (
    <main className="grid min-h-dvh place-items-center bg-[var(--core-color-canvas)] px-5 py-10 text-[var(--core-color-text-primary)]">
      <div className="w-full max-w-sm">
        <a href="/" className="flex justify-center" aria-label="CORE home"><BrandLogo markSize={34} /></a>
        <section className="fos-card mt-8 p-6 sm:p-8">
          <h1 className="text-xl">{title}</h1>
          {message && <p role="status" className="mt-4 rounded-lg bg-[var(--core-color-surface-muted)] px-3 py-2.5 text-sm leading-6">{message}</p>}
          {content}
        </section>
      </div>
    </main>
  );
}
