import type { RestaurantSummary } from "@zesto/shared";
import { Link } from "react-router";
import { useRestaurants } from "../../../api/restaurants";
import ClockIcon from "../../../components/icons/ClockIcon";
import TagIcon from "../../../components/icons/TagIcon";
import Badge from "../../../components/ui/Badge";
import Card from "../../../components/ui/Card";
import Chip from "../../../components/ui/Chip";
import FoodImage from "../../../components/ui/FoodImage";
import ListState from "../../../components/ui/ListState";
import Rating from "../../../components/ui/Rating";
import SectionHeader from "../../../components/ui/SectionHeader";
import Skeleton from "../../../components/ui/Skeleton";
import { cx } from "../../../lib/cx";
import { formatPrice } from "../../../lib/format";
import { useInView } from "../../../lib/hooks/useInView";
import HeartButton from "../../account/HeartButton";
import layout from "./SectionLayout.module.css";
import styles from "./RestaurantGrid.module.css";

const COUNT = 6;

/** Badge colours for restaurant tags; others use the Badge default. */
const TAG_COLORS: Record<string, string> = {
  "Most Loved": "#FF5200",
  Trending: "#FF7A3D",
  "Healthy Pick": "#2DAA6E",
  New: "#5B7FFF",
  "Fan Favourite": "#FFAA00",
  Premium: "#E25FAD",
};

function RestaurantCard({ restaurant: r, delay }: { restaurant: RestaurantSummary; delay: number }) {
  const [ref, inView] = useInView<HTMLDivElement>();
  const tag = r.tags[0];
  const offer = r.offers[0]?.description;

  return (
    <Card
      ref={ref}
      className={cx(styles.card, inView && styles.cardVisible)}
      style={{ "--delay": `${delay}ms` }}
    >
      <div className={styles.imgWrap}>
        <FoodImage
          src={r.image}
          alt={r.name}
          className={styles.img}
          loading="lazy"
          sizes="(max-width: 640px) 88vw, (max-width: 1024px) 45vw, 380px"
          widths={[320, 480, 640, 800]}
        />
        {tag && (
          <Badge className={styles.tag} style={{ background: TAG_COLORS[tag] }}>
            {tag}
          </Badge>
        )}
        <HeartButton kind="restaurants" id={r.id} name={r.name} className={styles.like} />
        {offer && (
          <div className={styles.offer}>
            <TagIcon />
            {offer}
          </div>
        )}
      </div>
      <div className={styles.body}>
        <h3 className={styles.name}>
          {/* Stretched over the whole card; the heart sits above it. */}
          <Link to={`/restaurant/${r.slug}`} className={styles.link}>
            {r.name}
          </Link>
        </h3>
        <p className={styles.cuisine}>{r.cuisines.join(" · ")}</p>
        <div className={styles.meta}>
          <Rating value={r.rating} />
          <Chip>
            <ClockIcon />
            {r.etaMin}–{r.etaMax} min
          </Chip>
          <Chip>{formatPrice(r.priceForTwo)} for two</Chip>
        </div>
      </div>
    </Card>
  );
}

function RestaurantCardSkeleton() {
  return (
    <Card className={styles.skeletonCard}>
      <Skeleton height={190} radius={0} />
      <div className={styles.skeletonBody}>
        <Skeleton width="65%" height={18} />
        <Skeleton width="45%" height={13} />
        <div className={styles.skeletonMeta}>
          {[48, 70, 92].map((width) => (
            <Skeleton key={width} width={width} height={22} radius={999} />
          ))}
        </div>
      </div>
    </Card>
  );
}

export default function RestaurantGrid() {
  const query = useRestaurants({ sort: "rating", limit: COUNT });
  const restaurants = query.data?.pages[0]?.items;

  return (
    <section className={cx(layout.section, styles.restaurants)}>
      <div className={layout.inner}>
        <SectionHeader eyebrow="Top Picks" title="Restaurants Near You" cta="See All" />
        <ListState
          query={query}
          items={restaurants}
          loadingLabel="Loading restaurants"
          errorTitle="Couldn't load restaurants"
          empty={{ title: "No restaurants yet", message: "We're not delivering here yet. Check back soon." }}
          skeleton={
            <div className={styles.grid}>
              {Array.from({ length: COUNT }, (_, i) => (
                <RestaurantCardSkeleton key={i} />
              ))}
            </div>
          }
        >
          {(items) => (
            <div className={styles.grid}>
              {items.map((r, i) => (
                <RestaurantCard key={r.id} restaurant={r} delay={i * 80} />
              ))}
            </div>
          )}
        </ListState>
      </div>
    </section>
  );
}
