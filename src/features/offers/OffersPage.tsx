import type { OfferListItem } from "@zesto/shared";
import { useState } from "react";
import { Link } from "react-router";
import { useOffers } from "../../api/offers";
import { toast } from "../../components/toast/toastStore";
import Button from "../../components/ui/Button";
import ListState from "../../components/ui/ListState";
import Skeleton from "../../components/ui/Skeleton";
import { cx } from "../../lib/cx";
import { offerHeadline, offerLimits } from "../../lib/offers";
import styles from "./OffersPage.module.css";

type Filter = "all" | "code" | "auto";
const FILTERS: { value: Filter; label: string }[] = [
  { value: "all", label: "All offers" },
  { value: "code", label: "With a code" },
  { value: "auto", label: "Automatic" },
];

function CopyCode({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      toast.success(`Copied ${code}. Paste it at checkout.`);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error(`Couldn't copy it. The code is ${code}.`);
    }
  };
  return (
    <div className={styles.code}>
      <span className={styles.codeText}>{code}</span>
      <button type="button" className={styles.copy} onClick={copy} aria-label={`Copy code ${code}`}>
        {copied ? "Copied ✓" : "Copy"}
      </button>
    </div>
  );
}

function OfferCard({ offer }: { offer: OfferListItem }) {
  const limits = offerLimits(offer);
  const headline = offerHeadline(offer);
  // The limits if there are any, else the description, unless it only repeats the headline ("20% off").
  const terms = limits.length > 0 ? limits.join(" · ") : offer.description.toLowerCase() === headline.toLowerCase() ? null : offer.description;
  return (
    <li className={styles.card}>
      <p className={styles.headline}>{headline}</p>
      {terms && <p className={styles.terms}>{terms}</p>}
      <p className={styles.where}>
        at <Link to={`/restaurant/${offer.restaurant.slug}`}>{offer.restaurant.name}</Link>
        {!offer.restaurant.isOpen && <span className={styles.closed}> · closed now</span>}
      </p>
      {offer.code ? <CopyCode code={offer.code} /> : <p className={styles.auto}>✓ Applied automatically at checkout</p>}
    </li>
  );
}

export default function OffersPage() {
  const query = useOffers({ limit: 20 });
  const [filter, setFilter] = useState<Filter>("all");
  const all = query.data?.pages.flatMap((page) => page.items);
  const shown = all?.filter((o) => filter === "all" || (filter === "code") === Boolean(o.code));

  return (
    <div className={styles.page}>
      <title>Offers · Zesto</title>
      <h1 className={styles.title}>Offers</h1>
      <p className={styles.lead}>Every deal on Zesto. Codes go in the coupon box at checkout; one offer per order.</p>

      <div className={styles.filters} role="group" aria-label="Show">
        {FILTERS.map(({ value, label }) => (
          <button
            key={value}
            type="button"
            className={cx(styles.filter, filter === value && styles.filterOn)}
            aria-pressed={filter === value}
            onClick={() => setFilter(value)}
          >
            {label}
          </button>
        ))}
      </div>

      <ListState
        query={query}
        items={shown}
        loadingLabel="Loading offers"
        errorTitle="Couldn't load offers"
        empty={{ icon: "🏷️", title: filter === "all" ? "No offers right now" : "None of these right now", message: "New deals turn up all the time. Check back soon." }}
        skeleton={
          <div className={styles.grid}>
            {Array.from({ length: 6 }, (_, i) => (
              <Skeleton key={i} height={170} radius={20} />
            ))}
          </div>
        }
      >
        {(items) => (
          <ul className={styles.grid}>
            {items.map((offer) => (
              <OfferCard key={`${offer.restaurant.slug}-${offer.code ?? offer.description}`} offer={offer} />
            ))}
          </ul>
        )}
      </ListState>

      {query.hasNextPage && (
        <Button variant="ghost" className={styles.more} onClick={() => query.fetchNextPage()} disabled={query.isFetchingNextPage}>
          {query.isFetchingNextPage ? "Loading…" : "Show more offers"}
        </Button>
      )}
    </div>
  );
}
