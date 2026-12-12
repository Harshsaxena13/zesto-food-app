import type { ChatCard, DishResult, MenuItem, Order } from "@zesto/shared";
import { Link } from "react-router";
import FoodImage from "../../../components/ui/FoodImage";
import Button from "../../../components/ui/Button";
import VegMark from "../../../components/ui/VegMark";
import { toast } from "../../../components/toast/toastStore";
import { formatPrice } from "../../../lib/format";
import QuantityControl from "../../cart/QuantityControl";
import { addManyToCart, toCartDish, useCartStore } from "../../cart/cartStore";
import { STATUS_LABEL, formatDateTime, formatTime } from "../../orders/orderFormat";
import type { CardEntry } from "../chatStore";
import styles from "./ChatCards.module.css";

interface CardProps {
  entry: CardEntry;
  /** Following a link: on a phone the panel covers the page, so it closes. */
  onNavigate: () => void;
  onResolve: (resolved: CardEntry["resolved"]) => void;
}

const kcal = (dish: Pick<MenuItem, "calories">) => (dish.calories !== undefined ? `${dish.calories} kcal` : "kcal not listed");

/** One dish: photo, name, restaurant, price, calories, and the menu's own Add / quantity control. */
function DishRow({ dish, onNavigate }: { dish: DishResult; onNavigate: () => void }) {
  const unavailable = !dish.isAvailable || !dish.restaurant.isOpen;
  return (
    <li className={styles.dish}>
      <FoodImage src={dish.image} alt="" className={styles.dishImage} sizes="56px" widths={[96, 160]} />
      <div className={styles.dishBody}>
        <Link to={`/restaurant/${dish.restaurant.slug}`} className={styles.dishName} onClick={onNavigate}>
          <VegMark isVeg={dish.isVeg} />
          <span>{dish.name}</span>
        </Link>
        <p className={styles.muted}>{dish.restaurant.name}</p>
        <p className={styles.dishFacts}>
          <strong>{formatPrice(dish.price)}</strong> · {kcal(dish)}
        </p>
      </div>
      {unavailable ? (
        <span className={styles.unavailable}>{dish.restaurant.isOpen ? "Sold out" : "Closed"}</span>
      ) : (
        <QuantityControl
          restaurant={{ slug: dish.restaurant.slug, name: dish.restaurant.name }}
          dish={toCartDish(dish)}
          className={styles.add}
        />
      )}
    </li>
  );
}

function DishList({ dishes, onNavigate }: { dishes: DishResult[]; onNavigate: () => void }) {
  return (
    <ul className={styles.card} aria-label="Dishes">
      {dishes.map((dish) => (
        <DishRow key={dish.id} dish={dish} onNavigate={onNavigate} />
      ))}
    </ul>
  );
}

/** Protein, carbs and fat as shares of the meal's energy (4, 4 and 9 kcal per gram). */
function MacroBar({ items }: { items: { dish: MenuItem; qty: number }[] }) {
  const sum = (pick: (d: MenuItem) => number | undefined) => items.reduce((n, { dish, qty }) => n + (pick(dish) ?? 0) * qty, 0);
  const grams = { protein: sum((d) => d.protein), carbs: sum((d) => d.carbs), fat: sum((d) => d.fat) };
  const energy = { protein: grams.protein * 4, carbs: grams.carbs * 4, fat: grams.fat * 9 };
  const total = energy.protein + energy.carbs + energy.fat;
  const calories = sum((d) => d.calories);
  const partial = items.some(({ dish }) => dish.calories === undefined || dish.protein === undefined);
  if (total === 0) return <p className={styles.muted}>Nutrition not listed for these dishes.</p>;

  const share = (n: number) => Math.round((n / total) * 100);
  const rows = [
    { key: "protein", label: "Protein", grams: grams.protein, pct: share(energy.protein) },
    { key: "carbs", label: "Carbs", grams: grams.carbs, pct: share(energy.carbs) },
    { key: "fat", label: "Fat", grams: grams.fat, pct: share(energy.fat) },
  ] as const;
  return (
    <figure className={styles.macros}>
      <div
        className={styles.macroBar}
        role="img"
        aria-label={`Energy from protein ${rows[0].pct}%, carbs ${rows[1].pct}%, fat ${rows[2].pct}%`}
      >
        {rows.map((r) => (
          <span key={r.key} className={styles[r.key]} style={{ flexGrow: r.pct }} />
        ))}
      </div>
      <figcaption className={styles.macroLegend}>
        {rows.map((r) => (
          <span key={r.key}>
            <i className={styles[r.key]} aria-hidden="true" />
            {r.label} {Math.round(r.grams)} g
          </span>
        ))}
        <span className={styles.kcal}>
          {partial ? "at least " : ""}
          {calories.toLocaleString("en-IN")} kcal
        </span>
      </figcaption>
    </figure>
  );
}

function ComboCard({ card, onNavigate }: { card: Extract<ChatCard, { type: "combo" }>; onNavigate: () => void }) {
  const restaurant = { slug: card.restaurant.slug, name: card.restaurant.name };
  const addAll = () => {
    const result = addManyToCart(restaurant, card.items.map(({ dish, qty }) => ({ dish: toCartDish(dish), qty })));
    if (result === "added") toast.success(`Added the combo from ${restaurant.name} to your cart.`);
  };
  return (
    <section className={styles.card} aria-label={`Combo from ${restaurant.name}`}>
      <header className={styles.cardHead}>
        <p className={styles.cardTitle}>Combo for {card.people}</p>
        <Link to={`/restaurant/${restaurant.slug}`} className={styles.muted} onClick={onNavigate}>
          {restaurant.name}
        </Link>
      </header>
      <ul className={styles.lines}>
        {card.items.map(({ dish, qty }) => (
          <li key={dish.id}>
            <VegMark isVeg={dish.isVeg} />
            <span className={styles.lineName}>
              {qty}× {dish.name}
            </span>
            <span>{formatPrice(dish.price * qty)}</span>
          </li>
        ))}
      </ul>
      <MacroBar items={card.items} />
      <footer className={styles.cardFoot}>
        <p>
          <strong>{formatPrice(card.itemTotal)}</strong>
          <span className={styles.muted}> · {formatPrice(Math.round(card.itemTotal / card.people))} each</span>
        </p>
        <Button size="sm" onClick={addAll} disabled={!card.restaurant.isOpen}>
          Add all
        </Button>
      </footer>
    </section>
  );
}

/** Resolves with whether the "Replace cart?" dialog ended with `slug`'s food in the cart. */
const afterReplaceDialog = (slug: string) =>
  new Promise<boolean>((resolve) => {
    const stop = useCartStore.subscribe((s) => {
      if (s.pendingAdd) return;
      stop();
      resolve(s.restaurant?.slug === slug);
    });
  });

/** The assistant's proposal, which does nothing until the customer confirms it. */
function CartConfirmCard({ entry, onResolve, onNavigate }: CardProps) {
  const card = entry.card as Extract<ChatCard, { type: "cart_proposal" }>;
  const restaurant = { slug: card.restaurant.slug, name: card.restaurant.name };

  const confirm = async () => {
    const cart = useCartStore.getState();
    // The card already asked about replacing this exact cart: no second question.
    if (card.replaces && cart.restaurant?.slug === card.replaces.slug) cart.clear();
    const result = addManyToCart(restaurant, card.items.map(({ dish, qty }) => ({ dish: toCartDish(dish), qty })));
    if (result === "added") onResolve("added");
    else if (result === "needs-replace" && (await afterReplaceDialog(restaurant.slug))) onResolve("added");
  };

  return (
    <section className={styles.card} aria-label="Add to cart?">
      <header className={styles.cardHead}>
        <p className={styles.cardTitle}>Add to your cart?</p>
        <p className={styles.muted}>{restaurant.name}</p>
      </header>
      <ul className={styles.lines}>
        {card.items.map(({ dish, qty }) => (
          <li key={dish.id}>
            <VegMark isVeg={dish.isVeg} />
            <span className={styles.lineName}>
              {qty}× {dish.name}
              <span className={styles.muted}> · {kcal(dish)}</span>
            </span>
            <span>{formatPrice(dish.price * qty)}</span>
          </li>
        ))}
      </ul>
      <p className={styles.total}>
        Item total <strong>{formatPrice(card.itemTotal)}</strong>
      </p>
      {card.replaces && !entry.resolved && <p className={styles.warn}>This replaces the food from {card.replaces.name} in your cart.</p>}
      {entry.resolved === "added" ? (
        <p className={styles.resolved} role="status">
          ✓ Added to your cart.{" "}
          <Link to="/cart" onClick={onNavigate}>
            View cart
          </Link>
        </p>
      ) : entry.resolved === "dismissed" ? (
        <p className={styles.muted} role="status">
          Not added.
        </p>
      ) : (
        <div className={styles.actions}>
          <Button size="sm" onClick={() => void confirm()}>
            Confirm
          </Button>
          <Button size="sm" variant="ghost" onClick={() => onResolve("dismissed")}>
            Cancel
          </Button>
        </div>
      )}
    </section>
  );
}

function RestaurantCard({ card, onNavigate }: { card: Extract<ChatCard, { type: "restaurant" }>; onNavigate: () => void }) {
  const r = card.restaurant;
  return (
    <section className={styles.card} aria-label={r.name}>
      <header className={styles.cardHead}>
        <p className={styles.cardTitle}>{r.name}</p>
        <p className={styles.muted}>
          ★ {r.rating.toFixed(1)} · {r.etaMin}–{r.etaMax} min · {formatPrice(r.priceForTwo)} for two{r.isOpen ? "" : " · Closed"}
        </p>
      </header>
      <p className={styles.muted}>{r.cuisines.join(", ")}</p>
      <Link to={`/restaurant/${r.slug}`} className={styles.cta} onClick={onNavigate}>
        See the menu →
      </Link>
    </section>
  );
}

function OffersCard({ card, onNavigate }: { card: Extract<ChatCard, { type: "offers" }>; onNavigate: () => void }) {
  return (
    <ul className={styles.card} aria-label="Offers">
      {card.offers.slice(0, 6).map((o, i) => (
        <li key={i} className={styles.offer}>
          <span className={styles.code}>{o.code ?? "AUTO"}</span>
          <span>
            {o.description}
            <Link to={`/restaurant/${o.restaurant.slug}`} className={styles.muted} onClick={onNavigate}>
              {" "}
              · {o.restaurant.name}
            </Link>
          </span>
        </li>
      ))}
    </ul>
  );
}

function OrderRow({ order, onNavigate, detailed }: { order: Order; onNavigate: () => void; detailed?: boolean }) {
  return (
    <li className={styles.order}>
      <div>
        <p className={styles.cardTitle}>{order.restaurant.name}</p>
        <p className={styles.muted}>
          {STATUS_LABEL[order.status]}
          {detailed && order.estimatedDeliveryAt ? ` · arriving by ${formatTime(order.estimatedDeliveryAt)}` : ` · ${formatDateTime(order.placedAt)}`}
          {" · "}
          {formatPrice(order.bill.total)}
        </p>
      </div>
      <Link to={`/orders/${order.id}`} className={styles.cta} onClick={onNavigate}>
        {detailed ? "Track" : "View"}
      </Link>
    </li>
  );
}

export default function ChatCardView(props: CardProps) {
  const { card } = props.entry;
  switch (card.type) {
    case "dishes":
      return <DishList dishes={card.dishes} onNavigate={props.onNavigate} />;
    case "dish":
      return <DishList dishes={[card.dish]} onNavigate={props.onNavigate} />;
    case "combo":
      return <ComboCard card={card} onNavigate={props.onNavigate} />;
    case "cart_proposal":
      return <CartConfirmCard {...props} />;
    case "restaurant":
      return <RestaurantCard card={card} onNavigate={props.onNavigate} />;
    case "offers":
      return <OffersCard card={card} onNavigate={props.onNavigate} />;
    case "order":
      return (
        <ul className={styles.card} aria-label="Your order">
          <OrderRow order={card.order} onNavigate={props.onNavigate} detailed />
        </ul>
      );
    case "orders":
      return (
        <ul className={styles.card} aria-label="Your recent orders">
          {card.orders.map((order) => (
            <OrderRow key={order.id} order={order} onNavigate={props.onNavigate} />
          ))}
        </ul>
      );
  }
}
