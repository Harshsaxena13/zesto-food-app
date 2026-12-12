import type { Order, PlaceOrderRequest } from "@zesto/shared";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useNavigate } from "react-router";
import { ApiError, errorMessage } from "../../api/client";
import { toast } from "../../components/toast/toastStore";
import { useCartStore } from "../cart/cartStore";
import { orderKeys } from "../orders/api";
import { createPaymentOrder, placeCodOrder, verifyPayment } from "./api";
import type { PaymentMethod } from "./PaymentPicker";
import { PaymentCancelled, payWithRazorpay } from "./razorpay";

/**
 * Places the order: cash on delivery in one request; online through Razorpay (create order → pay in
 * Razorpay's window → verify). `onStale` runs when the server says the price or availability changed.
 */
export function usePlaceOrder() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [placing, setPlacing] = useState(false);

  const done = (order: Order, message: string) => {
    queryClient.setQueryData(orderKeys.detail(order.id), order);
    navigate(`/orders/${order.id}`, { replace: true });
    useCartStore.getState().clear();
    toast.success(message);
  };

  const place = async (request: PlaceOrderRequest, method: PaymentMethod, requestId: string, onStale: () => void) => {
    setPlacing(true);
    try {
      if (method === "cod") {
        done(await placeCodOrder({ ...request, requestId }), "Order placed! Pay the rider when it arrives.");
        return;
      }
      const payment = await createPaymentOrder(request);
      const result = await payWithRazorpay(payment, (reason) =>
        toast.error(`That payment didn't go through: ${reason} You can try again.`),
      );
      let order: Order;
      try {
        order = await verifyPayment(result);
      } catch {
        // The money moved but confirming it here failed; Razorpay's webhook still creates the order.
        navigate("/orders", { replace: true });
        useCartStore.getState().clear();
        toast.error("Payment received. We're still confirming your order; it'll show up here shortly.");
        return;
      }
      done(order, "Payment received. Your order is placed!");
    } catch (err) {
      if (err instanceof PaymentCancelled) {
        toast.error("Payment cancelled. Your order hasn't been placed.");
      } else {
        toast.error(errorMessage(err, "We couldn't place your order. Please try again."));
        if (err instanceof ApiError && err.status === 409) onStale();
      }
    } finally {
      setPlacing(false);
    }
  };

  return { place, placing };
}
