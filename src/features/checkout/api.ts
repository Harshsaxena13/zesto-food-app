import {
  type CodOrderRequest,
  OrderResponseSchema,
  PaymentOrderSchema,
  type PlaceOrderRequest,
  type QuoteRequest,
  QuoteSchema,
  type VerifyPaymentRequest,
} from "@zesto/shared";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { apiFetch } from "../../api/client";

export const checkoutKeys = {
  quote: (request: QuoteRequest) => ["checkout", "quote", request] as const,
};

/** POST /checkout/quote: the server's bill for this order. Keeps showing the last bill while a new one loads. */
export function useQuote(request: QuoteRequest) {
  return useQuery({
    queryKey: checkoutKeys.quote(request),
    queryFn: ({ signal }) => apiFetch("/checkout/quote", QuoteSchema, { method: "POST", body: request, signal }),
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  });
}

/** POST /offers/apply: the bill with this coupon; rejects with the reason if it doesn't apply. */
export const applyCoupon = (request: QuoteRequest & { couponCode: string }) =>
  apiFetch("/offers/apply", QuoteSchema, { method: "POST", body: request });

/** POST /orders: cash on delivery. */
export const placeCodOrder = (request: CodOrderRequest) =>
  apiFetch("/orders", OrderResponseSchema, { method: "POST", body: request }).then((r) => r.order);

/** POST /payments/order: prices the order and opens a Razorpay order for it. */
export const createPaymentOrder = (request: PlaceOrderRequest) =>
  apiFetch("/payments/order", PaymentOrderSchema, { method: "POST", body: request });

/** POST /payments/verify: Razorpay's signed result in, the placed order out. */
export const verifyPayment = (result: VerifyPaymentRequest) =>
  apiFetch("/payments/verify", OrderResponseSchema, { method: "POST", body: result }).then((r) => r.order);
