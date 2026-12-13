export type CustomerPaymentCheckoutInput = {
  secretKey: string;
  txRef: string;
  amount: number;
  currency: string;
  redirectUrl: string;
  customer: { name: string; email: string };
  description: string;
};

export type CustomerPaymentTransaction = {
  id: string;
  txRef: string;
  status: string;
  amount: number;
  currency: string;
};

type FlutterwaveResponse<T> = {
  status?: string;
  message?: string;
  data?: T;
};

type FlutterwaveCheckoutResponse = { link?: string };
type FlutterwaveVerifyResponse = {
  id?: number | string;
  tx_ref?: string;
  status?: string;
  amount?: number | string;
  currency?: string;
};

type Fetcher = typeof fetch;

const API_ORIGIN = "https://api.flutterwave.com";
const CHECKOUT_HOST = "checkout.flutterwave.com";

function validAmount(amount: number) {
  return Number.isFinite(amount) && amount > 0 && amount <= 1_000_000_000;
}

function validCurrency(currency: string) {
  return /^[A-Z]{3}$/.test(currency);
}

function validEmail(email: string) {
  return email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function safeEqual(left: string, right: string) {
  if (!left || !right || left.length !== right.length) return false;
  let difference = 0;
  for (let index = 0; index < left.length; index++) {
    difference |= left.charCodeAt(index) ^ right.charCodeAt(index);
  }
  return difference === 0;
}

export function verifyFlutterwaveWebhookSignature(
  receivedSignature: string | null,
  configuredSecretHash: string | undefined,
) {
  return Boolean(
    configuredSecretHash &&
      receivedSignature &&
      safeEqual(receivedSignature, configuredSecretHash),
  );
}

export function isMatchingSuccessfulCustomerPayment(
  transaction: CustomerPaymentTransaction,
  expected: { txRef: string; amount: number; currency: string },
) {
  return (
    transaction.status === "successful" &&
    transaction.txRef === expected.txRef &&
    transaction.amount === expected.amount &&
    transaction.currency === expected.currency &&
    Number.isFinite(transaction.amount) &&
    validAmount(expected.amount) &&
    validCurrency(expected.currency)
  );
}

export function readFlutterwaveWebhookEvent(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const event = value as { event?: unknown; data?: unknown };
  if (event.event !== "charge.completed" || !event.data || typeof event.data !== "object") {
    return null;
  }
  const data = event.data as { id?: unknown; tx_ref?: unknown };
  const id = typeof data.id === "number" || typeof data.id === "string" ? String(data.id) : "";
  const txRef = typeof data.tx_ref === "string" ? data.tx_ref : "";
  return id && txRef ? { id, txRef } : null;
}

export async function createFlutterwaveCheckout(
  input: CustomerPaymentCheckoutInput,
  fetcher: Fetcher = fetch,
) {
  if (
    !input.secretKey ||
    !input.txRef ||
    input.txRef.length > 120 ||
    !validAmount(input.amount) ||
    !validCurrency(input.currency) ||
    !validEmail(input.customer.email) ||
    input.customer.name.trim().length < 2 ||
    input.customer.name.length > 120
  ) {
    throw new Error("Invalid customer payment checkout details.");
  }

  const redirect = new URL(input.redirectUrl);
  if (redirect.protocol !== "https:") {
    throw new Error("Customer payment return URL must use HTTPS.");
  }

  const response = await fetcher(`${API_ORIGIN}/v3/payments`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${input.secretKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      tx_ref: input.txRef,
      amount: input.amount,
      currency: input.currency,
      redirect_url: redirect.toString(),
      customer: {
        name: input.customer.name.trim(),
        email: input.customer.email.trim().toLowerCase(),
      },
      customizations: {
        title: "Secure payment",
        description: input.description.slice(0, 200),
      },
    }),
  });

  const payload = (await response.json()) as FlutterwaveResponse<FlutterwaveCheckoutResponse>;
  if (!response.ok || payload.status !== "success" || !payload.data?.link) {
    throw new Error("The payment provider could not create checkout.");
  }

  let checkoutUrl: URL;
  try {
    checkoutUrl = new URL(payload.data.link);
  } catch {
    throw new Error("The payment provider returned an invalid checkout URL.");
  }
  if (
    checkoutUrl.protocol !== "https:" ||
    checkoutUrl.hostname !== CHECKOUT_HOST ||
    checkoutUrl.username ||
    checkoutUrl.password
  ) {
    throw new Error("The payment provider returned an untrusted checkout destination.");
  }

  return checkoutUrl.toString();
}

export async function verifyFlutterwaveTransaction(
  input: { secretKey: string; transactionId: string },
  fetcher: Fetcher = fetch,
): Promise<CustomerPaymentTransaction> {
  if (!input.secretKey || !/^\d{1,32}$/.test(input.transactionId)) {
    throw new Error("Invalid payment verification request.");
  }

  const response = await fetcher(
    `${API_ORIGIN}/v3/transactions/${encodeURIComponent(input.transactionId)}/verify`,
    {
      headers: { Authorization: `Bearer ${input.secretKey}` },
      cache: "no-store",
    },
  );
  const payload = (await response.json()) as FlutterwaveResponse<FlutterwaveVerifyResponse>;
  const data = payload.data;
  if (
    !response.ok ||
    payload.status !== "success" ||
    !data ||
    String(data.id) !== input.transactionId ||
    typeof data.tx_ref !== "string" ||
    typeof data.status !== "string" ||
    !validCurrency(String(data.currency)) ||
    !Number.isFinite(Number(data.amount))
  ) {
    throw new Error("The payment provider could not verify this transaction.");
  }

  return {
    id: String(data.id),
    txRef: data.tx_ref,
    status: data.status,
    amount: Number(data.amount),
    currency: String(data.currency),
  };
}
