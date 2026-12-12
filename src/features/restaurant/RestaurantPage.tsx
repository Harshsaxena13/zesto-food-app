import type { RestaurantDetail } from "@zesto/shared";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useParams } from "react-router";
import { ApiError } from "../../api/client";
import { useRestaurant } from "../../api/restaurants";
import SimplePage from "../../components/SimplePage";
import Button from "../../components/ui/Button";
import EmptyState from "../../components/ui/EmptyState";
import ErrorState from "../../components/ui/ErrorState";
import Skeleton from "../../components/ui/Skeleton";
import { useScrollSpy } from "../../lib/hooks/useScrollSpy";
import { useProfile } from "../account/api";
import MenuItemCard from "./MenuItemCard";
import MenuToolbar from "./MenuToolbar";
import MobileCartBar from "./MobileCartBar";
import RestaurantHero from "./RestaurantHero";
import { filterMenu, sectionId } from "./menuFilter";
import styles from "./RestaurantPage.module.css";

export default function RestaurantPage() {
  const { slug = "" } = useParams();
  const query = useRestaurant(slug);

  if (query.isPending) return <RestaurantSkeleton />;
  if (query.isError) {
    if (query.error instanceof ApiError && query.error.status === 404) {
      return (
        <SimplePage
          eyebrow="Not found"
          title="We couldn't find that restaurant"
          description="It may have changed its name or left Zesto. Plenty of others are cooking."
        />
      );
    }
    return (
      <div className={styles.page}>
        <ErrorState
          title="Couldn't load this restaurant"
          error={query.error}
          onRetry={() => query.refetch()}
          retrying={query.isFetching}
        />
      </div>
    );
  }
  // Keyed so filters and scroll position start fresh for each restaurant.
  return <Restaurant key={query.data.slug} restaurant={query.data} />;
}

function Restaurant({ restaurant }: { restaurant: RestaurantDetail }) {
  // Diet preferences (when signed in): vegetarians start on "Veg only", allergens get flagged.
  const profile = useProfile();
  const [vegChoice, setVegOnly] = useState<boolean | null>(null);
  const vegOnly = vegChoice ?? profile.data?.dietPrefs.veg ?? false;
  const allergens = profile.data?.dietPrefs.allergens;
  const avoid = useMemo(() => new Set(allergens ?? []), [allergens]);
  const [search, setSearch] = useState("");
  const sections = useMemo(
    () => filterMenu(restaurant.menu, { vegOnly, query: search }),
    [restaurant.menu, vegOnly, search],
  );
  const ids = useMemo(() => sections.map((s) => sectionId(s.category)), [sections]);

  // Scroll-spy reads sections against the bottom of the stuck toolbar.
  const toolbarRef = useRef<HTMLDivElement>(null);
  const stuckBottom = useCallback(() => {
    const toolbar = toolbarRef.current;
    return toolbar ? parseFloat(getComputedStyle(toolbar).top) + toolbar.offsetHeight : 0;
  }, []);
  const spied = useScrollSpy(ids, stuckBottom);

  // While a tab's smooth scroll passes other sections, keep that tab highlighted.
  const [jumpingTo, setJumpingTo] = useState<string | null>(null);
  const endJump = useRef<() => void>(undefined);
  useEffect(() => () => endJump.current?.(), []);
  const jumpTo = (id: string) => {
    const section = document.getElementById(id);
    if (!section) return;
    endJump.current?.();
    setJumpingTo(id);
    const smooth = !matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: section.getBoundingClientRect().top + window.scrollY - stuckBottom(), behavior: smooth ? "smooth" : "auto" });

    const done = () => {
      clearTimeout(timeout);
      window.removeEventListener("scrollend", done);
      setJumpingTo((current) => (current === id ? null : current));
    };
    const timeout = setTimeout(done, 1000); // no scrollend if there was nowhere to scroll
    window.addEventListener("scrollend", done);
    endJump.current = done;
  };

  const cartRestaurant = useMemo(() => ({ slug: restaurant.slug, name: restaurant.name }), [restaurant.slug, restaurant.name]);
  const filtered = vegOnly || search.trim() !== "";

  return (
    <div className={styles.page}>
      <title>{`${restaurant.name} · Zesto`}</title>
      <RestaurantHero restaurant={restaurant} />

      <MenuToolbar
        ref={toolbarRef}
        sections={sections}
        activeId={jumpingTo ?? spied}
        onJump={jumpTo}
        search={search}
        onSearch={setSearch}
        vegOnly={vegOnly}
        onVegOnly={setVegOnly}
        showVegToggle={!restaurant.isPureVeg}
      />

      <div className={styles.menu}>
        {sections.map(({ category, items }) => {
          const id = sectionId(category);
          return (
            <section key={id} id={id} className={styles.section} aria-labelledby={`${id}-title`}>
              <h2 id={`${id}-title`} className={styles.sectionTitle}>
                {category} <span className={styles.sectionCount}>({items.length})</span>
              </h2>
              <div className={styles.grid}>
                {items.map((item) => (
                  <MenuItemCard key={item.id} item={item} restaurant={cartRestaurant} canOrder={restaurant.isOpen} avoid={avoid} />
                ))}
              </div>
            </section>
          );
        })}

        {sections.length === 0 && (
          <EmptyState
            icon="🔍"
            title={filtered ? "No dishes match" : "The menu is empty"}
            message={
              filtered
                ? `Nothing${vegOnly ? " vegetarian" : ""}${search.trim() ? ` matches “${search.trim()}”` : ""} here.`
                : "This restaurant hasn't added any dishes yet."
            }
            action={
              filtered && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setSearch("");
                    setVegOnly(false);
                  }}
                >
                  Clear filters
                </Button>
              )
            }
          />
        )}
      </div>

      <MobileCartBar />
    </div>
  );
}

function RestaurantSkeleton() {
  return (
    <div className={styles.page} role="status" aria-label="Loading restaurant">
      <Skeleton height={280} radius={24} />
      <div className={styles.skeletonFacts}>
        <Skeleton width={120} height={40} />
        <Skeleton width={110} height={40} />
        <Skeleton width={110} height={40} />
      </div>
      <Skeleton width="60%" height={42} radius={999} />
      <div className={styles.grid}>
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} height={150} radius={14} />
        ))}
      </div>
    </div>
  );
}
