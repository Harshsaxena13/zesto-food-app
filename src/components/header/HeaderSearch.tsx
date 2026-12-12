import { type KeyboardEvent, useEffect, useId, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { SEARCH_MIN_LENGTH, useSearch } from "../../api/search";
import { cx } from "../../lib/cx";
import { formatPrice } from "../../lib/format";
import { useDebouncedValue } from "../../lib/hooks/useDebouncedValue";
import { useHotkey } from "../../lib/hooks/useHotkey";
import SearchIcon from "../icons/SearchIcon";
import Button from "../ui/Button";
import FoodImage from "../ui/FoodImage";
import Skeleton from "../ui/Skeleton";
import VegMark from "../ui/VegMark";
import styles from "./HeaderSearch.module.css";

const DEBOUNCE_MS = 250;
const SHORTCUT = /Mac|iPhone|iPad/.test(navigator.userAgent) ? "⌘K" : "Ctrl K";

interface Option {
  id: string;
  href: string;
  kind: "restaurant" | "dish";
  title: string;
  detail: string;
  image?: string;
  isVeg?: boolean;
}

function LoadingRows() {
  return (
    <div className={styles.loading} role="status" aria-label="Searching">
      {[0, 1, 2].map((i) => (
        <div key={i} className={styles.loadingRow}>
          <Skeleton width={40} height={40} radius={10} />
          <div className={styles.loadingText}>
            <Skeleton width="55%" height={13} />
            <Skeleton width="35%" height={11} />
          </div>
        </div>
      ))}
    </div>
  );
}

/** Header search: debounced GET /search with a keyboard-navigable results dropdown. */
export default function HeaderSearch() {
  const [text, setText] = useState("");
  const [open, setOpen] = useState(false);
  const [activeId, setActiveId] = useState<string>();
  const inputRef = useRef<HTMLInputElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const listboxId = useId();
  const navigate = useNavigate();

  const term = text.trim();
  const debounced = useDebouncedValue(term, DEBOUNCE_MS);
  const search = useSearch(debounced);
  const settled = term === debounced && !search.isFetching;

  useHotkey("k", () => {
    inputRef.current?.focus();
    inputRef.current?.select();
  });

  useEffect(() => {
    if (!open) return;
    const closeIfOutside = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", closeIfOutside);
    return () => document.removeEventListener("pointerdown", closeIfOutside);
  }, [open]);

  const restaurants: Option[] = (search.data?.restaurants?.items ?? []).map(
    (r) => ({
      id: `r-${r.id}`,
      href: `/restaurant/${r.slug}`,
      kind: "restaurant",
      title: r.name,
      detail: [
        r.cuisines.slice(0, 2).join(" · "),
        `★ ${r.rating}`,
        !r.isOpen && "Closed",
      ]
        .filter(Boolean)
        .join(" · "),
      image: r.image,
    }),
  );
  const dishes: Option[] = (search.data?.dishes?.items ?? []).map((d) => ({
    id: `d-${d.id}`,
    href: `/restaurant/${d.restaurant.slug}`,
    kind: "dish",
    title: d.name,
    detail: `${d.restaurant.name} · ${formatPrice(d.price)}`,
    image: d.image,
    isVeg: d.isVeg,
  }));
  const options = [...restaurants, ...dishes];
  const activeIndex = options.findIndex((o) => o.id === activeId);
  const expanded = open && term.length >= SEARCH_MIN_LENGTH;
  const optionDomId = (option: Option) => `${listboxId}-${option.id}`;

  function go(href: string) {
    setOpen(false);
    setText("");
    inputRef.current?.blur();
    navigate(href);
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      if (!options.length) return;
      event.preventDefault();
      setOpen(true);
      const down = event.key === "ArrowDown";
      const next = down
        ? (activeIndex + 1) % options.length
        : activeIndex <= 0
          ? options.length - 1
          : activeIndex - 1;
      setActiveId(options[next].id);
    } else if (event.key === "Enter" && term.length >= SEARCH_MIN_LENGTH) {
      event.preventDefault();
      go(
        activeIndex >= 0
          ? options[activeIndex].href
          : `/search?q=${encodeURIComponent(term)}`,
      );
    } else if (event.key === "Escape") {
      if (expanded) setOpen(false);
      else inputRef.current?.blur();
    }
  }

  const renderGroup = (label: string, group: Option[]) =>
    group.length > 0 && [
      <li key={label} role="presentation" className={styles.group}>
        {label}
      </li>,
      ...group.map((option) => (
        <li
          key={option.id}
          id={optionDomId(option)}
          role="option"
          aria-selected={option.id === activeId}
          className={styles.option}
          onPointerEnter={() => setActiveId(option.id)}
          onPointerDown={(event) => event.preventDefault()} // keep focus in the input
          onClick={() => go(option.href)}
        >
          <FoodImage src={option.image} alt="" className={styles.thumb} sizes="40px" widths={[48, 96]} />
          <span className={styles.text}>
            <span className={styles.title}>
              {option.isVeg !== undefined && <VegMark isVeg={option.isVeg} />}
              {option.title}
            </span>
            <span className={styles.detail}>{option.detail}</span>
          </span>
        </li>
      )),
    ];

  return (
    <div ref={rootRef} className={cx("header-search-wrap", styles.wrap)}>
      <div className="header-search">
        <SearchIcon />
        <input
          ref={inputRef}
          className="search-input"
          type="text"
          placeholder="Search for food, restaurants…"
          value={text}
          onChange={(event) => {
            setText(event.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          role="combobox"
          aria-label="Search restaurants and dishes"
          aria-autocomplete="list"
          aria-expanded={expanded}
          aria-controls={listboxId}
          aria-activedescendant={
            activeIndex >= 0 ? optionDomId(options[activeIndex]) : undefined
          }
        />
        <kbd className="search-shortcut">{SHORTCUT}</kbd>
      </div>

      {expanded && (
        <div className={styles.dropdown}>
          {search.isError && !search.data ? (
            <div className={styles.status} role="alert">
              <span>Search isn't available right now.</span>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => search.refetch()}
                disabled={search.isFetching}
              >
                {search.isFetching ? "Retrying…" : "Try again"}
              </Button>
            </div>
          ) : options.length === 0 && settled && search.data ? (
            <p className={styles.status}>
              No restaurants or dishes match “{term}”.
            </p>
          ) : options.length === 0 ? (
            <LoadingRows />
          ) : (
            <ul
              id={listboxId}
              role="listbox"
              aria-label="Search results"
              className={cx(styles.list, !settled && styles.stale)}
            >
              {renderGroup("Restaurants", restaurants)}
              {renderGroup("Dishes", dishes)}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
