import crypto from "crypto";

/**
 * Razorpay helpers. Keys are read at runtime from the environment and never
 * reach the browser (only the public key id is sent to the checkout popup).
 *   RAZORPAY_KEY_ID        – public key id, safe to expose to the client
 *   RAZORPAY_KEY_SECRET    – secret, server-only; signs/verifies payments
 *   RAZORPAY_WEBHOOK_SECRET – server-only; verifies webhook calls
 */
const KEY_ID = process.env.RAZORPAY_KEY_ID ?? "";
const KEY_SECRET = process.env.RAZORPAY_KEY_SECRET ?? "";
const WEBHOOK_SECRET = process.env.RAZORPAY_WEBHOOK_SECRET ?? "";

export const razorpayKeyId = KEY_ID;

/** True once the storefront has keys to take online payments. */
export function isRazorpayConfigured(): boolean {
  return Boolean(KEY_ID && KEY_SECRET);
}

export type RazorpayOrder = { id: string; amount: number; currency: string; status: string };

/** Creates a Razorpay order for the given amount (in paise). */
export async function createRazorpayOrder(input: {
  amountPaise: number;
  receipt: string;
  notes?: Record<string, string>;
}): Promise<RazorpayOrder> {
  const auth = Buffer.from(`${KEY_ID}:${KEY_SECRET}`).toString("base64");
  const response = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: { Authorization: `Basic ${auth}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      amount: input.amountPaise,
      currency: "INR",
      receipt: input.receipt,
      notes: input.notes,
      payment_capture: 1, // capture automatically on success
    }),
  });
  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new Error(`Razorpay order create failed (${response.status}): ${detail.slice(0, 300)}`);
  }
  return (await response.json()) as RazorpayOrder;
}

/** Constant-time compare of two hex digests. */
function hexEquals(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  try {
    return crypto.timingSafeEqual(Buffer.from(a, "hex"), Buffer.from(b, "hex"));
  } catch {
    return false;
  }
}

/** Verifies the signature Razorpay Checkout returns to the browser after payment. */
export function isValidPaymentSignature(input: {
  razorpayOrderId: string;
  razorpayPaymentId: string;
  signature: string;
}): boolean {
  if (!KEY_SECRET) return false;
  const expected = crypto
    .createHmac("sha256", KEY_SECRET)
    .update(`${input.razorpayOrderId}|${input.razorpayPaymentId}`)
    .digest("hex");
  return hexEquals(expected, input.signature);
}

/** Verifies a webhook call using the raw request body and the webhook secret. */
export function isValidWebhookSignature(rawBody: string, signature: string | null): boolean {
  if (!WEBHOOK_SECRET || !signature) return false;
  const expected = crypto.createHmac("sha256", WEBHOOK_SECRET).update(rawBody).digest("hex");
  return hexEquals(expected, signature);
}
