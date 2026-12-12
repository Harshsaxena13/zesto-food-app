import type { Quote } from "@zesto/shared";
import { type FormEvent, useId, useState } from "react";
import { errorMessage } from "../../api/client";
import Button from "../../components/ui/Button";
import { formatPrice } from "../../lib/format";
import styles from "./CouponBox.module.css";

interface CouponBoxProps {
  offer: Quote["offer"];
  /** The code the customer applied, if any. */
  appliedCode: string | null;
  /** Why the applied code no longer works (say, the cart shrank below its minimum). */
  couponError: string | undefined;
  /** Rejects with the server's reason if the code doesn't apply. */
  onApply: (code: string) => Promise<void>;
  onRemove: () => void;
}

export default function CouponBox({ offer, appliedCode, couponError, onApply, onRemove }: CouponBoxProps) {
  const [code, setCode] = useState("");
  const [error, setError] = useState<string>();
  const [checking, setChecking] = useState(false);
  const errorId = useId();

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!code.trim()) return setError("Enter a code");
    setChecking(true);
    try {
      await onApply(code);
      setCode("");
      setError(undefined);
    } catch (err) {
      setError(errorMessage(err, "We couldn't check that code. Please try again."));
    } finally {
      setChecking(false);
    }
  };

  if (appliedCode && !couponError && offer?.code === appliedCode) {
    return (
      <div className={styles.applied} role="status">
        <span>
          <strong>{appliedCode}</strong> applied · you save {formatPrice(offer.discount)}
        </span>
        <button type="button" className={styles.remove} onClick={onRemove}>
          Remove
        </button>
      </div>
    );
  }

  const shown = error ?? couponError;
  return (
    <div className={styles.box}>
      {offer?.auto && (
        <p className={styles.auto} role="status">
          ✓ {offer.description} applied · you save {formatPrice(offer.discount)}
        </p>
      )}
      <form className={styles.form} onSubmit={submit} noValidate>
        <input
          className={styles.input}
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          placeholder="Coupon code"
          aria-label="Coupon code"
          aria-invalid={shown ? true : undefined}
          aria-describedby={shown ? errorId : undefined}
          autoCapitalize="characters"
          spellCheck={false}
          maxLength={20}
        />
        <Button type="submit" variant="ghost" size="sm" disabled={checking}>
          {checking ? "Checking…" : "Apply"}
        </Button>
      </form>
      {shown && (
        <p id={errorId} className={styles.error} role="alert">
          {shown}
          {couponError && !error && (
            <button type="button" className={styles.remove} onClick={onRemove}>
              Remove {appliedCode}
            </button>
          )}
        </p>
      )}
    </div>
  );
}
