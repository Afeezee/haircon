// -----------------------------------------------------------------------------
// Thin Paystack client. NGN amounts are sent in *kobo* (naira × 100).
// The only two calls we need are `initialize` (start a transaction) and
// `verify` (confirm on the callback / webhook).
// -----------------------------------------------------------------------------

const PAYSTACK_API = "https://api.paystack.co";

function secret(): string {
  const k = process.env.PAYSTACK_SECRET_KEY;
  if (!k) {
    throw new Error(
      "PAYSTACK_SECRET_KEY not set. Add it to .env.local to test the deposit flow.",
    );
  }
  return k;
}

export interface InitInput {
  amountNgn: number; // naira, we convert to kobo
  email: string;
  reference: string;
  callbackUrl: string;
  metadata?: Record<string, unknown>;
}

export interface InitResult {
  authorization_url: string;
  access_code: string;
  reference: string;
}

export async function initializeTransaction(
  input: InitInput,
): Promise<InitResult> {
  const res = await fetch(`${PAYSTACK_API}/transaction/initialize`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${secret()}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      amount: Math.round(input.amountNgn * 100), // kobo
      email: input.email,
      reference: input.reference,
      callback_url: input.callbackUrl,
      currency: "NGN",
      metadata: input.metadata,
    }),
  });
  const data = (await res.json()) as {
    status?: boolean;
    message?: string;
    data?: InitResult;
  };
  if (!res.ok || !data.status || !data.data) {
    throw new Error(
      `Paystack initialize failed: ${data.message ?? res.statusText}`,
    );
  }
  return data.data;
}

export interface VerifyResult {
  status: string; // "success" | "failed" | "abandoned" | ...
  amount: number; // kobo
  reference: string;
  metadata?: Record<string, unknown>;
}

export async function verifyTransaction(
  reference: string,
): Promise<VerifyResult> {
  const res = await fetch(
    `${PAYSTACK_API}/transaction/verify/${encodeURIComponent(reference)}`,
    {
      headers: { Authorization: `Bearer ${secret()}` },
      cache: "no-store",
    },
  );
  const data = (await res.json()) as {
    status?: boolean;
    message?: string;
    data?: VerifyResult;
  };
  if (!res.ok || !data.status || !data.data) {
    throw new Error(
      `Paystack verify failed: ${data.message ?? res.statusText}`,
    );
  }
  return data.data;
}
