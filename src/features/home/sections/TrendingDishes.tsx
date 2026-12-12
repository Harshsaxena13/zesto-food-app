import type { DishResult } from "@zesto/shared";
import { useTrendingDishes } from "../../../api/dishes";
import Card from "../../../components/ui/Card";
import FoodImage from "../../../components/ui/FoodImage";
import ListState from "../../../components/ui/ListState";
import PriceTag from "../../../components/ui/PriceTag";
import SectionHeader from "../../../components/ui/SectionHeader";
import Skeleton from "../../../components/ui/Skeleton";
import { cx } from "../../../lib/cx";
import { formatPrice } from "../../../lib/format";
import { useInView } from "../../../lib/hooks/useInView";
import HeartButton from "../../account/HeartButton";
import { addToCart, toCartDish, useCartStore, useLineQty } from "../../cart/cartStore";
import layout from "./SectionLayout.module.css";
import styles from "./TrendingDishes.module.css";

const COUNT = 5;

function DishCard({ dish, index }: { dish: DishResult; index: number }) {
  const [ref, inView] = useInView<HTMLDivElement>();
  const added = useLineQty(dish.id) > 0;

  return (
    <Card
      ref={ref}
      className={cx(styles.card, inView && styles.cardVisible)}
      style={{ "--delay": `${index * 80}ms` }}
    >
      <div className={styles.imgWrap}>
        <FoodImage src={dish.image} alt={dish.name} className={styles.img} loading="lazy" sizes="72px" widths={[96, 160, 240]} />
        <HeartButton kind="dishes" id={dish.id} name={dish.name} className={styles.heart} />
      </div>
      <div className={styles.info}>
        <p className={styles.name}>{dish.name}</p>
        <p className={styles.rest}>{dish.restaurant.name}</p>
        <div className={styles.foot}>
          <PriceTag>{formatPrice(dish.price)}</PriceTag>
          {dish.calories !== undefined && <span className={styles.cal}>{dish.calories} kcal</span>}
        </div>
      </div>
      <button
        type="button"
        className={cx(styles.add, added && styles.addDone)}
        aria-label={added ? `Remove ${dish.name} from cart` : `Add ${dish.name} to cart`}
        onClick={() =>
          added
            ? useCartStore.getState().setQty(dish.id, 0)
            : addToCart({ slug: dish.restaurant.slug, name: dish.restaurant.name }, toCartDish(dish))
        }
      >
        {added ? "✓" : "+"}
      </button>
    </Card>
  );
}

function DishCardSkeleton() {
  return (
    <Card className={styles.skeletonCard}>
      <Skeleton width={72} height={72} radius={12} />
      <div className={styles.skeletonInfo}>
        <Skeleton width="40%" height={16} />
        <Skeleton width="25%" height={13} />
        <Skeleton width="30%" height={15} />
      </div>
      <Skeleton width={38} height={38} radius={999} />
    </Card>
  );
}

export default function TrendingDishes() {
  const query = useTrendingDishes({ limit: COUNT });

  return (
    <section className={cx(layout.section, styles.dishes)}>
      <div className={layout.inner}>
        <SectionHeader eyebrow="Right Now" title="Trending Dishes 🔥" cta="View All" />
        <ListState
          query={query}
          items={query.data?.pages[0]?.items}
          loadingLabel="Loading trending dishes"
          errorTitle="Couldn't load trending dishes"
          empty={{ title: "Nothing trending right now", message: "Restaurants near you are closed. Check back soon." }}
          skeleton={
            <div className={styles.list}>
              {Array.from({ length: COUNT }, (_, i) => (
                <DishCardSkeleton key={i} />
              ))}
            </div>
          }
        >
          {(items) => (
            <div className={styles.list}>
              {items.map((d, i) => (
                <DishCard key={d.id} dish={d} index={i} />
              ))}
            </div>
          )}
        </ListState>
      </div>
    </section>
  );
}
