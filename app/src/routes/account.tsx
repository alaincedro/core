import { createFileRoute } from "@tanstack/react-router";
import { BrandLogo } from "@/components/brand-logo";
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
      { title: "Account & cloud workspace — Core" },
      {
        name: "description",
        content: "Securely access your Core account and cloud workspace.",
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
  const [message, setMessage] = useState("Checking account services…");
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
        if (active)
          setMessage(
            "Account services are temporarily unavailable. Your local workspace is not affected.",
          );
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
      } else if (active && !reset) {
        setMessage("Sign in to open your private workspace.");
      }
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
    setMessage(authMode === "register" ? "Creating your account…" : "Signing you in…");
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
    event.preventDefault(); setBusy(true); setMessage("Requesting password recovery…");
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
    setBusy(true); setMessage("Updating your password…");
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
    setMessage("Preparing secure checkout…");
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

  return (
    <main className="min-h-dvh bg-[#F8F8F6] px-5 py-10 text-[#090A0C]">
      <div className="mx-auto max-w-2xl">
        <a href="/" className="inline-flex items-center rounded-xl" aria-label="Core home">
          <BrandLogo markSize={38} />
        </a>
        <section className="fos-card mt-12 rounded-3xl p-7 shadow-[0_20px_60px_rgba(35,55,95,.07)] sm:p-10">
          <div className="text-xs font-bold uppercase tracking-[.16em] text-[#059669]">
            Account access
          </div>
          <h1 className="mt-4 text-3xl font-semibold tracking-tight">
            Your work, clients and business in one place.
          </h1>
          <p className="mt-5 text-sm leading-7 text-[#62635F]">
            {status.passwordLoginEnabled
              ? status.accountRegistrationEnabled
                ? "Create your account and verify your email before signing in to your private workspace."
                : "Sign in to your private workspace. New accounts are available by private invitation only."
              : "Account services are temporarily unavailable. Please try again later."}
          </p>
          {account ? (
            <div className="mt-8 rounded-2xl border border-[#059669]/20 bg-[#059669]/[.06] p-5">
              <div className="text-xs font-bold uppercase tracking-wider text-[#059669]">
                Signed in
              </div>
              <p className="mt-2 text-sm">{account.email}</p>
              <p className="mt-1 text-xs text-[#62635F]">Account type: {account.plan === "pro" ? "Pro" : account.plan === "demo" ? "Demo" : "Free"}</p>
              {subscription && (
                <div className="mt-4 rounded-xl border border-[#E2E1DC] bg-white/80 p-4">
                  <p className="text-xs font-semibold text-[#090A0C]">Subscription status: <span className="font-medium capitalize text-[#62635F]">{subscription.status.replaceAll("_", " ")}</span></p>
                  {subscription.current_period_end && Number.isFinite(Date.parse(subscription.current_period_end)) && (
                    <p className="mt-1 text-xs text-[#62635F]">Current billing period ends {new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(new Date(subscription.current_period_end))}.</p>
                  )}
                  <p className="mt-2 text-xs leading-5 text-[#62635F]">Your plan changes only after Core receives and verifies confirmation from the payment provider.</p>
                </div>
              )}
              <div className="mt-5 flex flex-wrap gap-3">
                <a
                  href="/app"
                  className="fos-primary-button rounded-full px-5 py-3 text-sm font-bold"
                >
                  Open workspace →
                </a>
                <button
                  onClick={signOut}
                  disabled={busy}
                  className="fos-secondary-button rounded-full px-5 py-3 text-sm disabled:opacity-50"
                >
                  Sign out
                </button>
              </div>
              {subscription && (
                <button
                  onClick={openBillingPortal}
                  disabled={busy}
                  className="mt-4 fos-secondary-button rounded-full px-5 py-3 text-sm disabled:opacity-50"
                >
                  Manage subscription & billing
                </button>
              )}
              <div className="mt-6 border-t border-[#E2E1DC] pt-5">
                <h2 className="text-sm font-semibold">Upgrade your workspace</h2>
                {account.plan === "pro" ? (
                  <p className="mt-2 text-xs leading-5 text-[#059669]">
                    Pro is active. Your paid subscription is confirmed.
                  </p>
                ) : status.monthlyPlanEnabled || status.yearlyPlanEnabled ? (
                  <div className="mt-3 flex flex-wrap gap-3">
                    {status.monthlyPlanEnabled && (
                      <button
                        onClick={() => startCheckout("monthly")}
                        disabled={busy}
                        className="fos-primary-button rounded-full px-5 py-3 text-sm font-bold disabled:opacity-50"
                      >
                        {`Choose monthly Pro${status.proMonthlyPrice ? ` · ${status.proMonthlyPrice}` : ""}`}
                      </button>
                    )}
                    {status.yearlyPlanEnabled && (
                      <button
                        onClick={() => startCheckout("yearly")}
                        disabled={busy}
                        className="fos-secondary-button rounded-full border-[#059669]/40 px-5 py-3 text-sm font-semibold text-[#059669] disabled:opacity-50"
                      >
                        {`Choose annual Pro${status.proYearlyPrice ? ` · ${status.proYearlyPrice}` : ""}`}
                      </button>
                    )}
                  </div>
                ) : (
                  <p className="mt-2 text-xs leading-5 text-[#62635F]">
                    CORE Pro capacity and billing logic are ready. Live checkout will open when the approved Paddle payment gateway configuration is connected.
                    Your current workspace remains available, and existing records will not be removed if you later change plans.
                  </p>
                )}
              </div>
            </div>
          ) : status.passwordLoginEnabled ? (
            <div className="mt-8 space-y-4">
              {authMode === "reset" ? (
                <form onSubmit={saveNewPassword} className="rounded-2xl border border-[#E2E1DC] bg-white p-5 sm:p-6">
                  <h2 className="text-base font-semibold">Choose a new password</h2>
                  <label className="mt-5 block text-xs font-semibold text-[#62635F]">New password
                    <input required type="password" autoComplete="new-password" minLength={14} maxLength={128} value={password} onChange={(event) => setPassword(event.target.value)} className="fos-field mt-2" />
                  </label>
                  <label className="mt-4 block text-xs font-semibold text-[#62635F]">Confirm new password
                    <input required type="password" autoComplete="new-password" minLength={14} maxLength={128} value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} className="fos-field mt-2" />
                  </label>
                  <p className="mt-3 text-xs leading-5 text-[#62635F]">Use a memorable passphrase of four unrelated words. At least 14 characters.</p>
                  <button disabled={busy} className="mt-5 w-full fos-primary-button rounded-full px-5 py-3 text-sm font-bold disabled:opacity-45">{busy ? "Updating…" : "Save new password"}</button>
                </form>
              ) : authMode === "reset-request" ? (
                <form onSubmit={requestPasswordReset} className="rounded-2xl border border-[#E2E1DC] bg-white p-5 sm:p-6">
                  <h2 className="text-base font-semibold">Reset your password</h2>
                  <label className="mt-5 block text-xs font-semibold text-[#62635F]">Account email
                    <input required type="email" autoComplete="email" maxLength={254} value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" className="fos-field mt-2" />
                  </label>
                  <button disabled={busy || !status.passwordResetEnabled} className="mt-5 w-full fos-primary-button rounded-full px-5 py-3 text-sm font-bold disabled:opacity-45">{busy ? "Sending…" : "Send recovery email"}</button>
                  {!status.passwordResetEnabled && <p className="mt-3 text-xs text-[#62635F]">Email recovery is not configured yet.</p>}
                  <button type="button" onClick={() => setAuthMode("login")} className="mt-4 text-sm font-semibold text-[#059669]">Back to sign in</button>
                </form>
              ) : (
                <form onSubmit={submitPasswordAuth} className="rounded-2xl border border-[#E2E1DC] bg-white p-5 sm:p-6">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <h2 className="text-base font-semibold">{authMode === "register" ? "Create your account" : "Welcome back"}</h2>
                      <p className="mt-1 text-xs leading-5 text-[#62635F]">{authMode === "register" ? "Create your free workspace. Verify your email to activate it." : "Sign in to continue to your workspace."}</p>
                    </div>
                    <span className="rounded-full bg-[#F0F0EC] px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#059669]">{authMode === "register" ? "New account" : "Secure login"}</span>
                  </div>
                  <label className="mt-5 block text-xs font-semibold text-[#62635F]">Email address
                    <input required type="email" autoComplete="email" maxLength={254} value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" className="fos-field mt-2" />
                  </label>
                  <label className="mt-4 block text-xs font-semibold text-[#62635F]">Password
                    <input required type="password" autoComplete={authMode === "register" ? "new-password" : "current-password"} minLength={authMode === "register" ? 14 : 1} maxLength={128} value={password} onChange={(event) => setPassword(event.target.value)} className="fos-field mt-2" />
                  </label>
                  {authMode === "register" && <>
                    <label className="mt-4 block text-xs font-semibold text-[#62635F]">Confirm password
                      <input required type="password" autoComplete="new-password" minLength={14} maxLength={128} value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} className="fos-field mt-2" />
                    </label>
                    <p className="mt-3 text-xs leading-5 text-[#62635F]">Make it strong and easy to remember: use four unrelated words, with spaces or separators. At least 14 characters. Never reuse a password from another service.</p>
                  </>}
                  <button disabled={busy || (authMode === "register" && !status.accountRegistrationEnabled)} className="mt-5 w-full fos-primary-button rounded-full px-5 py-3 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-45">{busy ? "Please wait…" : authMode === "register" ? "Create secure account" : "Sign in"}</button>
                  {authMode === "register" && !status.accountRegistrationEnabled && <p className="mt-3 text-xs leading-5 text-[#62635F]">Account storage is temporarily unavailable. Please try again shortly.</p>}
                  <div className="mt-5 flex flex-wrap items-center justify-between gap-3 text-sm">
                          {authMode === "login" ? <>
                      {status.passwordResetEnabled && <button type="button" onClick={() => setAuthMode("reset-request")} className="font-medium text-[#059669]">Forgot password?</button>}
                      {status.accountRegistrationEnabled && <button type="button" onClick={() => setAuthMode("register")} className="font-semibold text-[#059669]">Create an account</button>}
                    </> : <button type="button" onClick={() => setAuthMode("login")} className="font-semibold text-[#059669]">Already have an account? Sign in</button>}
                  </div>
                  {!status.accountRegistrationEnabled && <p className="mt-4 rounded-xl bg-[#F8F8F6] p-3 text-xs leading-5 text-[#62635F]">Account creation is temporarily unavailable. Core needs its account database and email verification service online.</p>}
                </form>
              )}

            </div>
          ) : (
            <div className="mt-8 rounded-2xl border border-[#E2E1DC] bg-white p-6">
              <h2 className="text-base font-semibold">Account access is being prepared.</h2>
              <p className="mt-2 text-sm leading-6 text-[#62635F]">You can still use the workspace on this device and export a backup of your records.</p>
              <a href="/app" className="mt-5 inline-flex fos-primary-button rounded-full px-5 py-3 text-sm font-bold">Continue to workspace ↗</a>
            </div>
          )}
          {message && (
            <p
              role="status"
              aria-live="polite"
              className="mt-5 rounded-xl bg-[#F8F8F6] p-4 text-sm leading-6 text-[#62635F]"
            >
              {message}
            </p>
          )}
        </section>
        {verificationNotice && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#090A0C]/65 p-5" onMouseDown={(event) => { if (event.target === event.currentTarget) setVerificationNotice(false); }}>
            <section role="dialog" aria-modal="true" aria-labelledby="verification-title" className="w-full max-w-md rounded-3xl bg-white p-7 shadow-2xl sm:p-8">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#F0F0EC] text-2xl text-[#059669]" aria-hidden="true">✉</div>
              <h2 id="verification-title" className="mt-5 text-2xl font-semibold tracking-tight text-[#090A0C]">Verify your email to activate Core</h2>
              <p className="mt-3 text-sm leading-6 text-[#62635F]">Your account has been created. We have sent a verification link to:</p>
              <p className="mt-2 break-all rounded-xl bg-[#F8F8F6] px-4 py-3 text-sm font-semibold text-[#090A0C]">{email.trim().toLowerCase()}</p>
              <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm leading-6 text-[#62635F]">
                <li>Open the verification email and select its confirmation link.</li>
                <li>If it is not in your inbox, check your spam or junk folder.</li>
                <li>After verification, return here and sign in to your workspace.</li>
              </ol>
              <p className="mt-4 text-xs leading-5 text-[#62635F]">You must verify this email before you can sign in. If the email does not arrive, check that the address above is correct.</p>
              <button type="button" autoFocus onClick={() => setVerificationNotice(false)} className="mt-6 w-full fos-primary-button rounded-full px-5 py-3 text-sm font-bold">Got it</button>
            </section>
          </div>
        )}
        <p className="mt-6 text-center text-xs text-[#62635F]">
          <a href="/app" className="underline">
            Workspace
          </a>{" "}
          ·{" "}
          <a href="/resources" className="underline">
            Guides
          </a>
        </p>
      </div>
    </main>
  );
}
