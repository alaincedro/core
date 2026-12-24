import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { BrandLogo } from "@/components/brand-logo";

type PaddleCheckoutEvent = { name?: string };
type PaddleWindow = Window & {
  Paddle?: {
    Environment: { set: (environment: "sandbox") => void };
    Initialize: (options: {
      token: string;
      checkout: {
        settings: {
          displayMode: "overlay";
          theme: "light";
          locale: "en";
          successUrl: string;
        };
      };
      eventCallback: (event: PaddleCheckoutEvent) => void;
    }) => void;
  };
};

let paddleInitialized = false;

export const Route = createFileRoute("/pay")({
  head: () => ({
    meta: [
      { title: "Secure checkout | Core" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: PaymentLinkPage,
});

function PaymentLinkPage() {
  const [status, setStatus] = useState("Preparing secure checkout…");
  const [configured, setConfigured] = useState<boolean | null>(null);
  const hasTransaction =
    typeof window !== "undefined" && new URLSearchParams(window.location.search).has("_ptxn");

  useEffect(() => {
    let active = true;
    let script: HTMLScriptElement | null = null;

    const paddleWindow = window as PaddleWindow;
    async function initialize() {
      try {
        const response = await fetch("/api/billing/config", { cache: "no-store" });
        if (!response.ok) throw new Error("Checkout configuration is unavailable.");
        const config = (await response.json()) as {
          configured: boolean;
          token: string | null;
          environment: "live" | "sandbox";
        };
        if (!active) return;
        setConfigured(config.configured);
        if (!config.configured || !config.token) {
          setStatus("Secure checkout is not configured yet. No payment has been taken.");
          return;
        }

        const initializePaddle = () => {
          if (!active || !paddleWindow.Paddle) {
            if (active) setStatus("The secure checkout service could not be loaded.");
            return;
          }
          if (paddleInitialized) {
            setStatus(
              hasTransaction
                ? "Checkout has already been initialized in this page. Return to your workspace to start a fresh session."
                : "No active payment session was found. Return to your workspace to start checkout.",
            );
            return;
          }
          if (config.environment === "sandbox") paddleWindow.Paddle.Environment.set("sandbox");
          paddleWindow.Paddle.Initialize({
            token: config.token as string,
            checkout: {
              settings: {
                displayMode: "overlay",
                theme: "light",
                locale: "en",
                successUrl: `${window.location.origin}/account?checkout=success`,
              },
            },
            eventCallback: (event) => {
              if (!active) return;
              if (event.name === "checkout.completed") {
                const completedUrl = new URL(window.location.href);
                completedUrl.searchParams.delete("_ptxn");
                window.history.replaceState({}, "", completedUrl.toString());
                setStatus(
                  "Payment submitted. Your subscription will activate after provider confirmation.",
                );
              } else if (event.name === "checkout.error") {
                setStatus(
                  "Checkout reported an error. No subscription activation has been assumed.",
                );
              }
            },
          });
          paddleInitialized = true;
          setStatus(
            hasTransaction
              ? "Secure checkout is ready. Complete the payment in the checkout window."
              : "No active payment session was found. Return to your workspace to start checkout.",
          );
        };

        if (paddleWindow.Paddle) {
          initializePaddle();
          return;
        }
        script = document.createElement("script");
        script.src = "https://cdn.paddle.com/paddle/v2/paddle.js";
        script.async = true;
        script.onload = initializePaddle;
        script.onerror = () => {
          if (active) setStatus("The secure checkout service could not be loaded.");
        };
        document.head.appendChild(script);
      } catch {
        if (active)
          setStatus("Secure checkout is temporarily unavailable. No payment has been taken.");
      }
    }

    void initialize();
    return () => {
      active = false;
    };
  }, [hasTransaction]);

  return (
    <main className="min-h-dvh bg-[var(--core-color-canvas)] px-5 py-16 text-[var(--core-color-text-primary)]">
      <div className="mx-auto flex min-h-[70vh] max-w-xl flex-col items-center justify-center text-center">
        <a href="/" aria-label="Core home"><BrandLogo markSize={40} /></a>
        <div className="mt-10 flex h-14 w-14 items-center justify-center rounded-2xl border border-[var(--core-color-border-default)] bg-white text-[var(--core-color-accent)]">
          <span aria-hidden="true">↗</span>
        </div>
        <h1 className="mt-7 text-3xl font-semibold tracking-tight">Secure checkout</h1>
        <p className="mt-4 max-w-md text-sm leading-7 text-[var(--core-color-text-secondary)]" aria-live="polite">
          {status}
        </p>
        {configured === false && (
          <p className="mt-3 text-xs text-[var(--core-color-text-secondary)]">
            Payment processing has not been enabled for this product.
          </p>
        )}
        <a
          href="/app"
          className="fos-secondary-button mt-8 rounded-xl px-5 py-3 text-sm"
        >
          Return to Core
        </a>
        <p className="mt-10 max-w-sm text-xs leading-5 text-[var(--core-color-text-secondary)]">
          Payments are processed by Paddle. Subscription access is updated only after a verified
          provider notification; this page does not activate paid access by itself.
        </p>
      </div>
    </main>
  );
}
