import type { OfferListItem } from "@zesto/shared";
import { useOffers } from "../../../api/offers";
import ListState from "../../../components/ui/ListState";
import SectionHeader from "../../../components/ui/SectionHeader";
import Skeleton from "../../../components/ui/Skeleton";
import { cx } from "../../../lib/cx";
import { offerHeadline, offerLimits } from "../../../lib/offers";
import layout from "./SectionLayout.module.css";
import styles from "./Offers.module.css";

const COUNT = 3;

/** Card backgrounds, cycled; `light` means light text. */
const CARD_STYLES = [
  { bg: "linear-gradient(135deg,#FF5200 0%,#FF9D6C 100%)", light: true },
  { bg: "linear-gradient(135deg,#1A1206 0%,#3D2B10 100%)", light: true },
  { bg: "linear-gradient(135deg,#FFAA00 0%,#FF7A3D 100%)", light: false },
];

/** e.g. "Up to ₹100 at The Spice Route", "On orders above ₹299 at Burger Lab". */
function terms(offer: OfferListItem) {
  const limits = offerLimits(offer);
  const text = limits.length ? `${limits.join(", ")} at ${offer.restaurant.name}` : `at ${offer.restaurant.name}`;
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function OfferCard({ offer, index }: { offer: OfferListItem; index: number }) {
  const { bg, light } = CARD_STYLES[index % CARD_STYLES.length];
  return (
    <div className={styles.card} style={{ background: bg, "--delay": `${index * 120}ms` }}>
      <div className={styles.cardInner}>
        <div>
          <p className={cx(styles.headline, light && styles.headlineLight)}>{offerHeadline(offer)}</p>
          <p className={cx(styles.sub, light && styles.subLight)}>{terms(offer)}</p>
        </div>
        <div className={cx(styles.codeWrap, light && styles.codeWrapLight)}>
          <span className={styles.codeLabel}>{offer.code ? "USE CODE" : "NO CODE NEEDED"}</span>
          <span className={styles.code}>{offer.code ?? "AUTO-APPLIED"}</span>
        </div>
      </div>
      <div className={styles.bgCircle} aria-hidden="true" />
    </div>
  );
}

export default function Offers() {
  const query = useOffers({ limit: COUNT });

  return (
    <section className={cx(layout.section, styles.offers)}>
      <div className={layout.inner}>
        <SectionHeader eyebrow="Limited Time" title="Deals You Can't Miss" cta="All Offers" />
        <ListState
          query={query}
          items={query.data?.pages[0]?.items}
          loadingLabel="Loading offers"
          errorTitle="Couldn't load offers"
          empty={{ icon: "🏷️", title: "No offers right now", message: "New deals land every week." }}
          skeleton={
            <div className={styles.grid}>
              {Array.from({ length: COUNT }, (_, i) => (
                <Skeleton key={i} height={196} radius={20} />
              ))}
            </div>
          }
        >
          {(items) => (
            <div className={styles.grid}>
              {items.map((offer, i) => (
                <OfferCard key={`${offer.restaurant.slug}-${i}`} offer={offer} index={i} />
              ))}
            </div>
          )}
        </ListState>
      </div>
    </section>
  );
}
