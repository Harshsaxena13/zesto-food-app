import type { Address, LatLng, Quote } from "@zesto/shared";
import type { UseQueryResult } from "@tanstack/react-query";
import { useState } from "react";
import Button from "../../components/ui/Button";
import ErrorState from "../../components/ui/ErrorState";
import Skeleton from "../../components/ui/Skeleton";
import { cx } from "../../lib/cx";
import AddressForm from "../account/AddressForm";
import styles from "./Checkout.module.css";

interface AddressPickerProps {
  addresses: UseQueryResult<Address[]>;
  selectedId: string | null;
  onSelect: (id: string) => void;
  /** The server's view of the selected address: distance and whether it's in range. */
  checked: Quote["address"] | undefined;
  restaurant: { name: string; location: LatLng };
  radiusKm: number;
}

const oneLine = (a: Address) => [a.line1, a.line2, a.landmark, `${a.city} ${a.postalCode}`].filter(Boolean).join(", ");

export default function AddressPicker({ addresses, selectedId, onSelect, checked, restaurant, radiusKm }: AddressPickerProps) {
  const [adding, setAdding] = useState(false);
  const list = addresses.data ?? [];
  const showForm = adding || (addresses.isSuccess && list.length === 0);

  return (
    <section className={styles.card} aria-labelledby="checkout-address">
      <h2 id="checkout-address" className={styles.cardTitle}>
        <span className={styles.step} aria-hidden="true">
          1
        </span>
        Delivery address
      </h2>

      {addresses.isPending ? (
        <Skeleton height={72} radius={14} />
      ) : addresses.isError ? (
        <ErrorState title="Couldn't load your addresses" error={addresses.error} onRetry={() => addresses.refetch()} retrying={addresses.isFetching} />
      ) : (
        <>
          {list.length > 0 && (
            <div className={styles.options} role="radiogroup" aria-labelledby="checkout-address">
              {list.map((address) => {
                const selected = address.id === selectedId;
                const note = selected && checked?.id === address.id ? checked : null;
                return (
                  <label key={address.id} className={cx(styles.option, selected && styles.optionOn)}>
                    <input type="radio" name="address" className={styles.radio} checked={selected} onChange={() => onSelect(address.id)} />
                    <span className={styles.optionBody}>
                      <span className={styles.optionTitle}>{address.label}</span>
                      <span className={styles.optionText}>{oneLine(address)}</span>
                      {note && note.distanceKm !== null && (
                        <span className={note.deliverable ? styles.optionMeta : styles.optionWarn}>
                          {note.deliverable
                            ? `${note.distanceKm} km from ${restaurant.name}`
                            : `${note.distanceKm} km away: outside the ${radiusKm} km delivery area`}
                        </span>
                      )}
                    </span>
                  </label>
                );
              })}
            </div>
          )}

          {showForm ? (
            <AddressForm
              restaurant={restaurant}
              onSaved={(address) => {
                onSelect(address.id);
                setAdding(false);
              }}
              onCancel={list.length > 0 ? () => setAdding(false) : undefined}
            />
          ) : (
            <Button variant="ghost" size="sm" onClick={() => setAdding(true)}>
              + Add a new address
            </Button>
          )}
        </>
      )}
    </section>
  );
}
