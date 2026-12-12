import type { PaymentOrder, VerifyPaymentRequest } from "@zesto/shared";

// Razorpay Checkout (https://razorpay.com/docs/payments/payment-gateway/web-integration/standard/):
// a script that opens Razorpay's own payment window, so card and UPI details never touch Zesto.

interface RazorpayOptions {
  key: string;
  amount: number;
  currency: string;
  order_id: string;
  name: string;
  description: string;
  prefill: { name?: string; email?: string; contact?: string };
  theme: { color: string };
  handler: (result: VerifyPaymentRequest) => void;
  modal: { ondismiss: () => void; confirm_close: boolean };
}
interface RazorpayCheckout {
  open(): void;
  on(event: "payment.failed", callback: (response: { error: { description: string } }) => void): void;
}
type RazorpayConstructor = new (options: RazorpayOptions) => RazorpayCheckout;

declare global {
  interface Window {
    Razorpay?: RazorpayConstructor;
  }
}

const SCRIPT_URL = "https://checkout.razorpay.com/v1/checkout.js";
let loading: Promise<RazorpayConstructor> | undefined;

/** Loads checkout.js once, on first use. A failed load can be retried. */
function loadCheckout(): Promise<RazorpayConstructor> {
  loading ??= new Promise<RazorpayConstructor>((resolve, reject) => {
    if (window.Razorpay) return resolve(window.Razorpay);
    const script = document.createElement("script");
    script.src = SCRIPT_URL;
    script.async = true;
    script.onload = () => (window.Razorpay ? resolve(window.Razorpay) : reject(new Error("The payment window didn't load.")));
    script.onerror = () => reject(new Error("Couldn't load the payment window. Check your connection and try again."));
    document.head.append(script);
  }).catch((err: unknown) => {
    loading = undefined;
    throw err;
  });
  return loading;
}

/** The customer closed the payment window without paying. */
export class PaymentCancelled extends Error {
  constructor() {
    super("Payment cancelled");
    this.name = "PaymentCancelled";
  }
}

/**
 * Opens Razorpay Checkout for `order`. Resolves with the signed result once paid; rejects with
 * PaymentCancelled if the window is closed first. A failed attempt is reported to `onFailure` while
 * the window stays open, so the customer can try another way to pay.
 */
export async function payWithRazorpay(order: PaymentOrder, onFailure: (message: string) => void): Promise<VerifyPaymentRequest> {
  const Razorpay = await loadCheckout();
  return new Promise((resolve, reject) => {
    const checkout = new Razorpay({
      key: order.keyId,
      amount: order.amount,
      currency: order.currency,
      order_id: order.razorpayOrderId,
      name: "Zesto",
      description: `Order from ${order.restaurantName}`,
      prefill: order.prefill,
      theme: { color: "#ff5200" },
      handler: resolve,
      modal: { ondismiss: () => reject(new PaymentCancelled()), confirm_close: true },
    });
    checkout.on("payment.failed", (response) => onFailure(response.error.description));
    checkout.open();
  });
}
