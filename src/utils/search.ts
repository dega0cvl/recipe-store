import { INGREDIENT_MASTER } from '../masters/ingredients';
import { SEASONING_MASTER } from '../masters/seasonings';
import type { NameMasterItem, Recipe } from '../types';

export function normalizeText(value: string): string {
  return value.normalize('NFKC').trim().toLowerCase()
    .replace(/[ァ-ヶ]/g, (char) => String.fromCharCode(char.charCodeAt(0) - 0x60));
}

export function findNames(master: NameMasterItem[], query: string): NameMasterItem[] {
  const term = normalizeText(query);
  return master.filter((item) => [item.name, ...item.aliases]
    .some((name) => normalizeText(name).includes(term)));
}

export function recipeMatches(recipe: Recipe, query: string): boolean {
  const names = (name: string, master: NameMasterItem[]) => [
    name, ...(master.find((item) => item.name === name)?.aliases ?? []),
  ];
  const fields = [
    recipe.title,
    ...recipe.ingredients.flatMap((item) => names(item.name, INGREDIENT_MASTER)),
    ...recipe.seasonings.flatMap((item) => names(item.name, SEASONING_MASTER)),
    ...recipe.steps,
  ];
  const term = normalizeText(query);
  return fields.some((text) => normalizeText(text).includes(term));
}
