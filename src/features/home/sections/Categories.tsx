import { useState } from "react";
import { useCategories } from "../../../api/categories";
import ListState from "../../../components/ui/ListState";
import SectionHeader from "../../../components/ui/SectionHeader";
import Skeleton from "../../../components/ui/Skeleton";
import { cx } from "../../../lib/cx";
import layout from "./SectionLayout.module.css";
import styles from "./Categories.module.css";

const COUNT = 10;

const EMOJI: Record<string, string> = {
  American: "🍔", BBQ: "🍖", Bento: "🍱", Biryani: "🍚", "Buddha Bowls": "🥗", Burgers: "🍔", Chicken: "🍗",
  Chinese: "🥡", "Dim Sum": "🥟", "Fast Food": "🍟", "Fried Chicken": "🍗", Healthy: "🥗", Italian: "🍝",
  Japanese: "🍱", Lebanese: "🧆", Mexican: "🌮", Momos: "🥟", Mughlai: "🍛", Noodles: "🍜", "North Indian": "🍛",
  "Pan-Asian": "🥢", Pasta: "🍝", Pizza: "🍕", Pizzeria: "🍕", "Protein Bowls": "💪", Ramen: "🍜", Salads: "🥗",
  "South Indian": "🥞", "Street Food": "🥙", Sushi: "🍣", Tacos: "🌮", Tandoor: "🔥", Thai: "🍲", Tibetan: "🥟",
  Wraps: "🥙",
};

/** Pill backgrounds, cycled. */
const COLORS = ["#FFF0E8", "#FFF8E8", "#FFF0F0", "#EDFAF2", "#EEF5FF", "#FFF5E8", "#FFF0F8", "#F5F0FF", "#FFF8EE", "#EEFFF5"];

export default function Categories() {
  const query = useCategories({ limit: COUNT });
  const [selected, setSelected] = useState<string>();
  const items = query.data?.pages[0]?.items;
  // The first (most popular) category is active until the user picks one.
  const active = selected ?? items?.[0]?.name;

  return (
    <section className={cx(layout.section, styles.categories)}>
      <div className={layout.inner}>
        <SectionHeader eyebrow="Browse by Mood" title="What are you craving?" />
        <ListState
          query={query}
          items={items}
          loadingLabel="Loading categories"
          errorTitle="Couldn't load categories"
          empty={{ title: "No categories yet" }}
          skeleton={
            <div className={styles.list}>
              {[104, 92, 118, 86, 124, 98, 110, 90].map((width, i) => (
                <Skeleton key={i} width={width} height={44} radius={999} />
              ))}
            </div>
          }
        >
          {(categories) => (
            <div className={styles.list}>
              {categories.map(({ name, restaurantCount }, i) => (
                <button
                  key={name}
                  type="button"
                  className={cx(styles.pill, active === name && styles.pillActive)}
                  style={{ "--cat-bg": COLORS[i % COLORS.length] }}
                  onClick={() => setSelected(name)}
                  title={`${restaurantCount} restaurant${restaurantCount === 1 ? "" : "s"}`}
                >
                  <span className={styles.emoji}>{EMOJI[name] ?? "🍽️"}</span>
                  <span className={styles.label}>{name}</span>
                </button>
              ))}
            </div>
          )}
        </ListState>
      </div>
    </section>
  );
}
