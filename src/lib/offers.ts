import type { Offer } from "@zesto/shared";
import { formatPrice } from "./format";

/** "50% OFF", "FLAT ₹75 OFF", "FREE DELIVERY", or the free item itself. */
export function offerHeadline(offer: Offer): string {
  switch (offer.kind) {
    case "percent":
      return `${offer.value}% OFF`;
    case "flat":
      return `FLAT ${formatPrice(offer.value ?? 0)} OFF`;
    case "free_delivery":
      return "FREE DELIVERY";
    case "free_item":
      return offer.description.toUpperCase();
  }
}

/** The offer's limits, e.g. ["up to ₹100", "on orders above ₹299"]; empty when it has none. */
export function offerLimits(offer: Offer): string[] {
  return [
    offer.maxDiscount ? `up to ${formatPrice(offer.maxDiscount)}` : "",
    offer.minOrder ? `on orders above ${formatPrice(offer.minOrder)}` : "",
  ].filter(Boolean);
}
