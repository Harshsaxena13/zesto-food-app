import { type DeliverySlot, deliverySlots } from "@zesto/shared";
import { useMemo } from "react";
import { cx } from "../../lib/cx";
import styles from "./Checkout.module.css";
import { groupSlotsByDay, slotWindow } from "./slotFormat";

interface SlotPickerProps {
  slot: DeliverySlot;
  onChange: (slot: DeliverySlot) => void;
  eta: { min: number; max: number };
}

export default function SlotPicker({ slot, onChange, eta }: SlotPickerProps) {
  const slots = useMemo(() => deliverySlots(), []);
  const scheduled = slot.type === "scheduled";

  return (
    <section className={styles.card} aria-labelledby="checkout-slot">
      <h2 id="checkout-slot" className={styles.cardTitle}>
        <span className={styles.step} aria-hidden="true">
          2
        </span>
        Delivery time
      </h2>
      <div className={styles.options} role="radiogroup" aria-labelledby="checkout-slot">
        <label className={cx(styles.option, !scheduled && styles.optionOn)}>
          <input type="radio" name="slot" className={styles.radio} checked={!scheduled} onChange={() => onChange({ type: "asap" })} />
          <span className={styles.optionBody}>
            <span className={styles.optionTitle}>As soon as possible</span>
            <span className={styles.optionText}>
              Arrives in about {eta.min}–{eta.max} min
            </span>
          </span>
        </label>
        <label className={cx(styles.option, scheduled && styles.optionOn, slots.length === 0 && styles.optionDisabled)}>
          <input
            type="radio"
            name="slot"
            className={styles.radio}
            checked={scheduled}
            disabled={slots.length === 0}
            onChange={() => onChange({ type: "scheduled", start: slots[0]! })}
          />
          <span className={styles.optionBody}>
            <span className={styles.optionTitle}>Schedule for later</span>
            <span className={styles.optionText}>A 30-minute slot, today or tomorrow, 9 am to 11 pm</span>
          </span>
        </label>
      </div>

      {scheduled && (
        <label className={styles.select}>
          Delivery slot
          <select value={slot.start} onChange={(e) => onChange({ type: "scheduled", start: e.target.value })}>
            {groupSlotsByDay(slots).map(([label, starts]) => (
              <optgroup key={label} label={label}>
                {starts.map((start) => (
                  <option key={start} value={start}>
                    {slotWindow(start)}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>
      )}
    </section>
  );
}
