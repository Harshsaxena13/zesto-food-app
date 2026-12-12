import { type Address, MAX_ADDRESSES } from "@zesto/shared";
import { useState } from "react";
import { errorMessage } from "../../api/client";
import { toast } from "../../components/toast/toastStore";
import Button from "../../components/ui/Button";
import ErrorState from "../../components/ui/ErrorState";
import Skeleton from "../../components/ui/Skeleton";
import AddressForm from "../account/AddressForm";
import { useAddresses, useDeleteAddress, useSetDefaultAddress } from "../account/api";
import styles from "./Profile.module.css";

const oneLine = (a: Address) => [a.line1, a.line2, a.landmark, `${a.city} ${a.postalCode}`].filter(Boolean).join(", ");

/** Saved addresses: add, edit, make default, delete. One form open at a time. */
export default function AddressBook() {
  const addresses = useAddresses();
  const setDefault = useSetDefaultAddress();
  const remove = useDeleteAddress();
  const [editing, setEditing] = useState<string | "new" | null>(null);
  const [confirming, setConfirming] = useState<string | null>(null);
  const list = addresses.data ?? [];

  const run = async (action: Promise<unknown>, done: string, failed: string) => {
    try {
      await action;
      toast.success(done);
    } catch (err) {
      toast.error(errorMessage(err, failed));
    }
  };

  return (
    <section className={styles.card} aria-labelledby="profile-addresses">
      <h2 id="profile-addresses" className={styles.cardTitle}>
        Addresses
      </h2>

      {addresses.isPending ? (
        <Skeleton height={90} radius={14} />
      ) : addresses.isError ? (
        <ErrorState title="Couldn't load your addresses" error={addresses.error} onRetry={() => addresses.refetch()} retrying={addresses.isFetching} />
      ) : (
        <>
          {list.length === 0 && editing !== "new" && <p className={styles.hint}>No saved addresses yet. Add one to check out faster.</p>}
          <ul className={styles.addresses}>
            {list.map((address) =>
              editing === address.id ? (
                <li key={address.id}>
                  <AddressForm initial={address} onSaved={() => setEditing(null)} onCancel={() => setEditing(null)} />
                </li>
              ) : (
                <li key={address.id} className={styles.address}>
                  <div className={styles.addressText}>
                    <p className={styles.addressLabel}>
                      {address.label}
                      {address.isDefault && <span className={styles.default}>Default</span>}
                    </p>
                    <p className={styles.hint}>{oneLine(address)}</p>
                    {address.phone && <p className={styles.hint}>📞 {address.phone}</p>}
                  </div>
                  <div className={styles.addressActions}>
                    {confirming === address.id ? (
                      <>
                        <span className={styles.confirm}>Delete this address?</span>
                        <Button
                          size="sm"
                          onClick={() => {
                            setConfirming(null);
                            void run(remove.mutateAsync(address.id), "Address deleted.", "We couldn't delete that address.");
                          }}
                        >
                          Delete
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => setConfirming(null)}>
                          Keep
                        </Button>
                      </>
                    ) : (
                      <>
                        <Button size="sm" variant="ghost" onClick={() => setEditing(address.id)} aria-label={`Edit ${address.label} address`}>
                          Edit
                        </Button>
                        {!address.isDefault && (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => void run(setDefault.mutateAsync(address.id), `${address.label} is now your default address.`, "We couldn't change your default address.")}
                            aria-label={`Make ${address.label} your default address`}
                          >
                            Make default
                          </Button>
                        )}
                        <Button size="sm" variant="ghost" onClick={() => setConfirming(address.id)} aria-label={`Delete ${address.label} address`}>
                          Delete
                        </Button>
                      </>
                    )}
                  </div>
                </li>
              ),
            )}
          </ul>

          {editing === "new" ? (
            <AddressForm onSaved={() => setEditing(null)} onCancel={() => setEditing(null)} />
          ) : (
            list.length < MAX_ADDRESSES && (
              <Button variant="ghost" size="sm" className={styles.add} onClick={() => setEditing("new")}>
                + Add an address
              </Button>
            )
          )}
        </>
      )}
    </section>
  );
}
