import type { MenuSection } from "@zesto/shared";

export interface MenuFilter {
  vegOnly: boolean;
  query: string;
}

/** Lowercase without accents, so "creme" finds "Crème brûlée". */
const fold = (text: string) => text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

/**
 * The menu narrowed to dishes that pass the filter. A dish matches when every word of the query
 * appears in its name, description or section; sections left empty are dropped.
 */
export function filterMenu(menu: MenuSection[], { vegOnly, query }: MenuFilter): MenuSection[] {
  const words = fold(query).split(/\s+/).filter(Boolean);
  return menu
    .map((section) => ({
      ...section,
      items: section.items.filter((item) => {
        if (vegOnly && !item.isVeg) return false;
        const text = fold(`${item.name} ${item.description} ${section.category}`);
        return words.every((word) => text.includes(word));
      }),
    }))
    .filter((section) => section.items.length > 0);
}

/** DOM id for a menu section: "Main Course" → "menu-main-course". */
export const sectionId = (category: string) =>
  `menu-${category.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`;
