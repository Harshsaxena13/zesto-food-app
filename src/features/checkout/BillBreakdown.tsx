import type { Bill } from "@zesto/shared";
import { cx } from "../../lib/cx";
import { formatPrice } from "../../lib/format";
import styles from "./BillBreakdown.module.css";

interface BillBreakdownProps {
  bill: Bill;
  /** Shown beside the discount, e.g. the coupon code. */
  discountLabel?: string;
  /** Shown beside the delivery fee, e.g. "2.4 km". */
  deliveryNote?: string;
}

/** The server's bill, line by line. Nothing here is computed on the device. */
export default function BillBreakdown({ bill, discountLabel, deliveryNote }: BillBreakdownProps) {
  const rows: { label: string; note?: string; value: string; className?: string }[] = [
    { label: "Item total", value: formatPrice(bill.itemTotal) },
    { label: "Delivery fee", note: deliveryNote, value: formatPrice(bill.deliveryFee) },
    { label: "Platform fee", value: formatPrice(bill.platformFee) },
    { label: "GST", note: "5% on food", value: formatPrice(bill.gst) },
  ];
  if (bill.discount > 0) {
    rows.push({ label: "Discount", note: discountLabel, value: `−${formatPrice(bill.discount)}`, className: styles.saving });
  }

  return (
    <dl className={styles.bill}>
      {rows.map(({ label, note, value, className }) => (
        <div key={label} className={cx(styles.row, className)}>
          <dt>
            {label}
            {note && <span className={styles.note}> · {note}</span>}
          </dt>
          <dd>{value}</dd>
        </div>
      ))}
      <div className={cx(styles.row, styles.total)}>
        <dt>To pay</dt>
        <dd>{formatPrice(bill.total)}</dd>
      </div>
    </dl>
  );
}
