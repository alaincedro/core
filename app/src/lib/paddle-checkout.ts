export function isPaddleClientTokenForEnvironment(
  token: string | undefined,
  environment: string | undefined,
) {
  if (!token) return false;
  if (environment === "live") return token.startsWith("live_");
  if (environment === "sandbox") return token.startsWith("test_");
  return false;
}

export function isValidPaddleDefaultPaymentLink(
  paymentLink: string | undefined,
  expectedOrigin?: string,
) {
  if (!paymentLink) return false;
  try {
    const parsed = new URL(paymentLink);
    return (
      parsed.protocol === "https:" &&
      parsed.pathname === "/pay" &&
      !parsed.search &&
      !parsed.hash &&
      (!expectedOrigin || parsed.origin === expectedOrigin)
    );
  } catch {
    return false;
  }
}

export function isAllowedPaddleCheckoutUrl(checkoutUrl: string, defaultPaymentLink: string) {
  if (!isValidPaddleDefaultPaymentLink(defaultPaymentLink)) return false;
  try {
    const expected = new URL(defaultPaymentLink);
    const returned = new URL(checkoutUrl);
    return (
      returned.protocol === "https:" &&
      returned.origin === expected.origin &&
      returned.pathname === expected.pathname &&
      Boolean(returned.searchParams.get("_ptxn")?.startsWith("txn_"))
    );
  } catch {
    return false;
  }
}
