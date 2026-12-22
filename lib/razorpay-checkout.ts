/** Browser side of Razorpay Checkout, shared by the bag and the balance payment on Track Order. */

export type RazorpayResponse = {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
};
type RazorpayInstance = { open: () => void; on: (event: string, cb: (resp: unknown) => void) => void };
type RazorpayOptions = {
  key: string;
  order_id: string;
  amount: number;
  currency: string;
  name: string;
  description?: string;
  prefill?: { name?: string; email?: string; contact?: string };
  theme?: { color?: string };
  handler: (response: RazorpayResponse) => void;
  modal?: { ondismiss?: () => void };
};
declare global {
  interface Window {
    Razorpay?: new (options: RazorpayOptions) => RazorpayInstance;
  }
}

/** Loads Razorpay Checkout once, on demand. Resolves false if it can't load. */
export function loadRazorpayScript(): Promise<boolean> {
  if (typeof window === "undefined") return Promise.resolve(false);
  if (window.Razorpay) return Promise.resolve(true);
  return new Promise((resolve) => {
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

/** Asks the server to check Razorpay's signature. Returns an error message, or null when verified. */
export async function verifyRazorpayPayment(response: RazorpayResponse): Promise<string | null> {
  try {
    const verify = await fetch("/api/orders/verify-payment", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(response),
    });
    if (verify.ok) return null;
    const result = await verify.json();
    return typeof result.error === "string" ? result.error : "We couldn't confirm your payment.";
  } catch {
    return "Payment went through but we couldn't confirm it. Please contact support with your order ID.";
  }
}
