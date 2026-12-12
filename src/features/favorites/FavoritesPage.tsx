import type { DishResult, RestaurantSummary } from "@zesto/shared";
import { Link } from "react-router";
import EmptyState from "../../components/ui/EmptyState";
import ErrorState from "../../components/ui/ErrorState";
import FoodImage from "../../components/ui/FoodImage";
import Rating from "../../components/ui/Rating";
import Skeleton from "../../components/ui/Skeleton";
import VegMark from "../../components/ui/VegMark";
import { formatPrice } from "../../lib/format";
import HeartButton from "../account/HeartButton";
import { useFavorites } from "../account/api";
import { toCartDish } from "../cart/cartStore";
import QuantityControl from "../cart/QuantityControl";
import styles from "./FavoritesPage.module.css";

function RestaurantTile({ restaurant: r }: { restaurant: RestaurantSummary }) {
  return (
    <li className={styles.tile}>
      <FoodImage src={r.image} alt="" className={styles.tileImage} loading="lazy" sizes="(max-width: 640px) 92vw, 260px" widths={[320, 480, 640]} />
      <HeartButton kind="restaurants" id={r.id} name={r.name} className={styles.heart} />
      <div className={styles.tileBody}>
        <Link to={`/restaurant/${r.slug}`} className={styles.tileName}>
          {r.name}
        </Link>
        <p className={styles.muted}>{r.cuisines.join(" · ")}</p>
        <p className={styles.meta}>
          <Rating value={r.rating} />
          <span>
            {r.etaMin}–{r.etaMax} min
          </span>
          {!r.isOpen && <span className={styles.closed}>Closed now</span>}
        </p>
      </div>
    </li>
  );
}

function DishRow({ dish }: { dish: DishResult }) {
  const orderable = dish.isAvailable && dish.restaurant.isOpen;
  return (
    <li className={styles.dish}>
      <FoodImage src={dish.image} alt="" className={styles.dishImage} loading="lazy" sizes="64px" widths={[96, 160]} />
      <div className={styles.dishBody}>
        <p className={styles.dishName}>
          <VegMark isVeg={dish.isVeg} /> {dish.name}
        </p>
        <p className={styles.muted}>
          from <Link to={`/restaurant/${dish.restaurant.slug}`}>{dish.restaurant.name}</Link> · {formatPrice(dish.price)}
        </p>
        {!orderable && <p className={styles.closed}>{dish.isAvailable ? "Restaurant closed now" : "Sold out today"}</p>}
      </div>
      <div className={styles.dishActions}>
        {orderable && <QuantityControl restaurant={{ slug: dish.restaurant.slug, name: dish.restaurant.name }} dish={toCartDish(dish)} />}
        <HeartButton kind="dishes" id={dish.id} name={dish.name} />
      </div>
    </li>
  );
}

export default function FavoritesPage() {
  const favorites = useFavorites();

  return (
    <div className={styles.page}>
      <title>Favourites · Zesto</title>
      <h1 className={styles.title}>Favourites</h1>

      {favorites.isPending ? (
        <div role="status" aria-label="Loading your favourites" className={styles.loading}>
          <Skeleton height={180} radius={20} />
          <Skeleton height={90} radius={16} />
        </div>
      ) : favorites.isError ? (
        <ErrorState title="Couldn't load your favourites" error={favorites.error} onRetry={() => favorites.refetch()} retrying={favorites.isFetching} />
      ) : (
        <>
          <section aria-labelledby="fav-restaurants" className={styles.section}>
            <h2 id="fav-restaurants" className={styles.sectionTitle}>
              Restaurants <span className={styles.count}>({favorites.data.restaurants.length})</span>
            </h2>
            {favorites.data.restaurants.length === 0 ? (
              <EmptyState icon="🤍" title="No favourite restaurants yet" message="Tap the heart on any restaurant to keep it here." />
            ) : (
              <ul className={styles.tiles}>
                {favorites.data.restaurants.map((r) => (
                  <RestaurantTile key={r.id} restaurant={r} />
                ))}
              </ul>
            )}
          </section>

          <section aria-labelledby="fav-dishes" className={styles.section}>
            <h2 id="fav-dishes" className={styles.sectionTitle}>
              Dishes <span className={styles.count}>({favorites.data.dishes.length})</span>
            </h2>
            {favorites.data.dishes.length === 0 ? (
              <EmptyState icon="🍽️" title="No favourite dishes yet" message="Tap the heart on a dish to reorder it in a tap." />
            ) : (
              <ul className={styles.dishes}>
                {favorites.data.dishes.map((d) => (
                  <DishRow key={d.id} dish={d} />
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </div>
  );
}
