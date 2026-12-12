import type { MenuSection } from "@zesto/shared";
import { type Ref, useEffect, useRef } from "react";
import SearchIcon from "../../components/icons/SearchIcon";
import { cx } from "../../lib/cx";
import { sectionId } from "./menuFilter";
import styles from "./MenuToolbar.module.css";

interface MenuToolbarProps {
  ref: Ref<HTMLDivElement>;
  sections: MenuSection[];
  /** The section in view, highlighted. */
  activeId: string | undefined;
  onJump: (id: string) => void;
  search: string;
  onSearch: (value: string) => void;
  vegOnly: boolean;
  onVegOnly: (value: boolean) => void;
  /** Hidden for pure-veg restaurants, where it would change nothing. */
  showVegToggle: boolean;
}

/** Sticks under the header: menu search, veg-only switch and a tab per section. */
export default function MenuToolbar({
  ref,
  sections,
  activeId,
  onJump,
  search,
  onSearch,
  vegOnly,
  onVegOnly,
  showVegToggle,
}: MenuToolbarProps) {
  const stripRef = useRef<HTMLElement>(null);

  // Keep the highlighted tab in view, centred, as the page scrolls.
  useEffect(() => {
    const strip = stripRef.current;
    const tab = strip?.querySelector<HTMLElement>('[aria-current="true"]');
    if (!strip || !tab) return;
    strip.scrollTo({ left: tab.offsetLeft - (strip.clientWidth - tab.offsetWidth) / 2, behavior: "smooth" });
  }, [activeId]);

  return (
    <div ref={ref} className={styles.toolbar}>
      <div className={styles.controls}>
        <label className={styles.search}>
          <SearchIcon />
          <input
            type="search"
            value={search}
            onChange={(e) => onSearch(e.target.value)}
            placeholder="Search the menu"
            aria-label="Search the menu"
            className={styles.input}
          />
        </label>
        {showVegToggle && (
          <button
            type="button"
            role="switch"
            aria-checked={vegOnly}
            className={cx(styles.veg, vegOnly && styles.vegOn)}
            onClick={() => onVegOnly(!vegOnly)}
          >
            <span className={styles.track} aria-hidden="true">
              <span className={styles.thumb} />
            </span>
            Veg only
          </button>
        )}
      </div>

      {sections.length > 0 && (
        <nav ref={stripRef} className={styles.tabs} aria-label="Menu sections">
          {sections.map(({ category, items }) => {
            const id = sectionId(category);
            const active = id === activeId;
            return (
              <button
                key={id}
                type="button"
                className={cx(styles.tab, active && styles.active)}
                aria-current={active ? "true" : undefined}
                onClick={() => onJump(id)}
              >
                {category}
                <span className={styles.count}>{items.length}</span>
              </button>
            );
          })}
        </nav>
      )}
    </div>
  );
}
