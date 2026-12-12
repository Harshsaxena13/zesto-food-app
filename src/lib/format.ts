const inr = (digits: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", minimumFractionDigits: digits, maximumFractionDigits: digits });
const wholeRupees = inr(0);
const withPaise = inr(2);

/** Paise → "₹320", or "₹320.50" when there are paise. */
export const formatPrice = (paise: number) => (paise % 100 === 0 ? wholeRupees : withPaise).format(paise / 100);

/** "Asha Verma" → "Asha". */
export const firstName = (name: string) => name.trim().split(/\s+/)[0] ?? name;
