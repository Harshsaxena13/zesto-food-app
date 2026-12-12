import { cx } from "../../lib/cx";
import styles from "./Checkout.module.css";

export type PaymentMethod = "online" | "cod";

interface PaymentPickerProps {
  method: PaymentMethod;
  onChange: (method: PaymentMethod) => void;
  /** Whether online payment is set up on the server. */
  online: boolean;
}

export default function PaymentPicker({ method, onChange, online }: PaymentPickerProps) {
  const choices = [
    {
      value: "online" as const,
      title: "Pay online",
      text: online ? "UPI, cards, netbanking or wallets, through Razorpay" : "Not available right now",
      disabled: !online,
    },
    { value: "cod" as const, title: "Cash on delivery", text: "Pay the rider when your food arrives", disabled: false },
  ];

  return (
    <section className={styles.card} aria-labelledby="checkout-payment">
      <h2 id="checkout-payment" className={styles.cardTitle}>
        <span className={styles.step} aria-hidden="true">
          3
        </span>
        Payment
      </h2>
      <div className={styles.options} role="radiogroup" aria-labelledby="checkout-payment">
        {choices.map(({ value, title, text, disabled }) => (
          <label key={value} className={cx(styles.option, method === value && styles.optionOn, disabled && styles.optionDisabled)}>
            <input
              type="radio"
              name="payment"
              className={styles.radio}
              checked={method === value}
              disabled={disabled}
              onChange={() => onChange(value)}
            />
            <span className={styles.optionBody}>
              <span className={styles.optionTitle}>{title}</span>
              <span className={styles.optionText}>{text}</span>
            </span>
          </label>
        ))}
      </div>
    </section>
  );
}
