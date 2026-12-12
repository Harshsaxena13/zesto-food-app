import type { Allergen } from "@zesto/shared";

/** How each allergen reads in a sentence: "Contains peanuts, tree nuts". */
export const ALLERGEN_LABEL: Record<Allergen, string> = {
  gluten: "gluten",
  dairy: "dairy",
  egg: "egg",
  peanut: "peanuts",
  tree_nut: "tree nuts",
  soy: "soy",
  fish: "fish",
  shellfish: "shellfish",
  sesame: "sesame",
  mustard: "mustard",
};
