import { type CartLine, DELIVERY_RADIUS_KM, type DeliverySlot, type QuoteRequest } from "@zesto/shared";
import { useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { Link } from "react-router";
import SimplePage from "../../components/SimplePage";
import Button from "../../components/ui/Button";
import ErrorState from "../../components/ui/ErrorState";
import Skeleton from "../../components/ui/Skeleton";
import VegMark from "../../components/ui/VegMark";
import { formatPrice } from "../../lib/format";
import { useCartStore } from "../cart/cartStore";
import AddressPicker from "./AddressPicker";
import { useAddresses } from "../account/api";
import { applyCoupon, checkoutKeys, useQuote } from "./api";
import BillBreakdown from "./BillBreakdown";
import CouponBox from "./CouponBox";
import PaymentPicker, { type PaymentMethod } from "./PaymentPicker";
import SlotPicker from "./SlotPicker";
import { usePlaceOrder } from "./usePlaceOrder";
import styles from "./Checkout.module.css";

export default function CheckoutPage() {
  const restaurant = useCartStore((s) => s.restaurant);
  const items = useCartStore((s) => s.items);
  if (!restaurant || items.length === 0) {
    return (
      <SimplePage eyebrow="Checkout" title="Your cart is empty" description="Add a few dishes, then come back here to check out." />
    );
  }
  return <Checkout restaurantSlug={restaurant.slug} items={items} />;
}

function Checkout({ restaurantSlug, items }: { restaurantSlug: string; items: CartLine[] }) {
  const queryClient = useQueryClient();
  const addresses = useAddresses();
  const [pickedAddress, setPickedAddress] = useState<string | null>(null);
  const addressId = pickedAddress ?? addresses.data?.[0]?.id ?? null; // the default comes first
  const [slot, setSlot] = useState<DeliverySlot>({ type: "asap" });
  const [coupon, setCoupon] = useState<string | null>(null);
  const [pickedMethod, setPickedMethod] = useState<PaymentMethod | null>(null);
  // One id per visit: a retried "Place order" can never order twice.
  const [requestId] = useState(() => crypto.randomUUID());
  const { place, placing } = usePlaceOrder();

  // Only dish ids and quantities go to the server; it prices everything.
  const request = useMemo<QuoteRequest>(
    () => ({
      restaurantSlug,
      items: items.map(({ menuItemId, qty }) => ({ menuItemId, qty })),
      ...(addressId ? { addressId } : {}),
      ...(coupon ? { couponCode: coupon } : {}),
    }),
    [restaurantSlug, items, addressId, coupon],
  );
  const quote = useQuote(request);
  const q = quote.data;
  const method = pickedMethod ?? (q?.payments.online ? "online" : "cod");

  const applyCode = async (code: string) => {
    const couponCode = code.trim().toUpperCase();
    const priced = await applyCoupon({ ...request, couponCode });
    queryClient.setQueryData(checkoutKeys.quote({ ...request, couponCode }), priced);
    setCoupon(couponCode);
  };

  if (quote.isError && !q) {
    return (
      <div className={styles.page}>
        <ErrorState title="We couldn't price your order" error={quote.error} onRetry={() => quote.refetch()} retrying={quote.isFetching} />
        <p className={styles.fine}>
          <Link to="/cart">Review your cart</Link>
        </p>
      </div>
    );
  }

  const ready = q !== undefined && !q.blocker && addressId !== null && !quote.isPlaceholderData && !quote.isFetching && !placing;
  const onPlace = () => {
    if (!q || !addressId) return;
    const stillApplies = coupon && !q.couponError;
    void place(
      {
        restaurantSlug,
        items: request.items,
        addressId,
        slot,
        ...(stillApplies ? { couponCode: coupon } : {}),
        expectedTotal: q.bill.total,
      },
      method,
      requestId,
      () => void quote.refetch(),
    );
  };

  return (
    <div className={styles.page}>
      <h1 className={styles.heading}>Checkout</h1>
      <div className={styles.layout}>
        <div className={styles.steps}>
          {q ? (
            <AddressPicker
              addresses={addresses}
              selectedId={addressId}
              onSelect={setPickedAddress}
              checked={q.address}
              restaurant={{ name: q.restaurant.name, location: q.restaurant.location }}
              radiusKm={DELIVERY_RADIUS_KM}
            />
          ) : (
            <Skeleton height={180} radius={24} />
          )}
          <SlotPicker slot={slot} onChange={setSlot} eta={{ min: q?.restaurant.etaMin ?? 30, max: q?.restaurant.etaMax ?? 40 }} />
          <PaymentPicker method={method} onChange={setPickedMethod} online={q?.payments.online ?? false} />
        </div>

        <aside className={styles.summary} aria-label="Order summary">
          <div className={styles.card}>
            {!q ? (
              <div role="status" aria-label="Pricing your order">
                <Skeleton width="50%" height={20} />
                <Skeleton height={120} radius={12} />
              </div>
            ) : (
              <>
                <Link to={`/restaurant/${q.restaurant.slug}`} className={styles.restaurant}>
                  {q.restaurant.name}
                </Link>
                <ul className={styles.items}>
                  {q.items.map((item) => (
                    <li key={item.menuItemId} className={styles.item}>
                      <VegMark isVeg={item.isVeg} />
                      <span className={styles.itemName}>
                        <span className={styles.itemQty}>{item.qty} ×</span> {item.name}
                      </span>
                      <span>{formatPrice(item.lineTotal)}</span>
                    </li>
                  ))}
                </ul>
                {q.unavailable.length > 0 && (
                  <p className={styles.unavailable}>Sold out, so left out: {q.unavailable.map((u) => u.name).join(", ")}.</p>
                )}
                <CouponBox offer={q.offer} appliedCode={coupon} couponError={q.couponError} onApply={applyCode} onRemove={() => setCoupon(null)} />
                <BillBreakdown
                  bill={q.bill}
                  discountLabel={q.offer?.code ?? q.offer?.description}
                  deliveryNote={q.address?.distanceKm != null ? `${q.address.distanceKm} km` : "base fee until you pick an address"}
                />
                {q.blocker && (
                  <p className={styles.blocker} role="status">
                    {q.blocker}
                  </p>
                )}
                <Button size="lg" className={styles.place} onClick={onPlace} disabled={!ready}>
                  {placing
                    ? method === "online"
                      ? "Waiting for payment…"
                      : "Placing order…"
                    : method === "online"
                      ? `Pay ${formatPrice(q.bill.total)}`
                      : `Place order · ${formatPrice(q.bill.total)}`}
                </Button>
                <p className={styles.fine}>Zesto checks every price again when you place the order.</p>
              </>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
