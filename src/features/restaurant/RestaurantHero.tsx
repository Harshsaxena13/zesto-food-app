import type { RestaurantDetail } from "@zesto/shared";
import { Link } from "react-router";
import FoodImage from "../../components/ui/FoodImage";
import Rating from "../../components/ui/Rating";
import { formatPrice } from "../../lib/format";
import { offerHeadline, offerLimits } from "../../lib/offers";
import HeartButton from "../account/HeartButton";
import styles from "./RestaurantHero.module.css";

const compact = new Intl.NumberFormat("en-IN", { notation: "compact", maximumFractionDigits: 1 });

/** Cover banner with the name, then rating · delivery time · price for two, then offers. */
export default function RestaurantHero({ restaurant }: { restaurant: RestaurantDetail }) {
  const { name, cuisines, rating, ratingCount, etaMin, etaMax, priceForTwo, isOpen, isPureVeg, offers } = restaurant;

  return (
    <header className={styles.hero}>
      <div className={styles.banner}>
        <FoodImage
          src={restaurant.images[0] ?? restaurant.image}
          alt=""
          className={styles.cover}
          sizes="(max-width: 1120px) 100vw, 1040px"
          widths={[480, 800, 1200, 1600]}
          fetchPriority="high"
        />
        <div className={styles.shade} aria-hidden="true" />
        <div className={styles.bannerText}>
          <Link to="/" className={styles.back}>
            ← All restaurants
          </Link>
          <div className={styles.badges}>
            {isPureVeg && <span className={styles.badge}>🌱 Pure veg</span>}
            {!isOpen && <span className={`${styles.badge} ${styles.closedBadge}`}>Closed now</span>}
          </div>
          <h1 className={styles.name}>{name}</h1>
          <p className={styles.cuisines}>{cuisines.join(" · ")}</p>
        </div>
        <HeartButton kind="restaurants" id={restaurant.id} name={name} className={styles.heart} />
      </div>

      <div className={styles.info}>
        <dl className={styles.facts}>
          <div className={styles.fact}>
            <dt>Rating</dt>
            <dd>
              <Rating value={rating} />
              <span className={styles.muted}>{compact.format(ratingCount)} ratings</span>
            </dd>
          </div>
          <div className={styles.fact}>
            <dt>Delivery time</dt>
            <dd>
              {etaMin}–{etaMax} min
            </dd>
          </div>
          <div className={styles.fact}>
            <dt>Cost for two</dt>
            <dd>{formatPrice(priceForTwo)}</dd>
          </div>
        </dl>

        {offers.length > 0 && (
          <ul className={styles.offers} aria-label="Offers">
            {offers.map((offer) => (
              <li key={`${offer.kind}-${offer.code ?? offer.description}`} className={styles.offer}>
                <span className={styles.offerIcon} aria-hidden="true">
                  %
                </span>
                <span className={styles.offerText}>
                  <strong>{offerHeadline(offer)}</strong>
                  <span>{[...offerLimits(offer), offer.code ? `use ${offer.code}` : "no code needed"].join(" · ")}</span>
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {!isOpen && (
        <p className={styles.closedNote}>
          {name} isn't taking orders right now. You can still browse the menu.
        </p>
      )}
    </header>
  );
}
