import { INGREDIENT_MASTER } from '../masters/ingredients';
import { SEASONING_MASTER } from '../masters/seasonings';
import type { RecipeData } from '../types';

const ingredientNames = new Set(INGREDIENT_MASTER.map((item) => item.name));
const seasoningNames = new Set(SEASONING_MASTER.map((item) => item.name));

export function validateRecipe(input: RecipeData) {
  const errors: Record<string, string> = {};
  const data: RecipeData = { title: input.title.trim(), ingredients: [], seasonings: [], steps: [] };
  if (!data.title) errors.title = 'レシピ名を入力してください。';

  input.ingredients.forEach((item, index) => {
    if (!item.name.trim() && !item.amount.trim()) return;
    if (!ingredientNames.has(item.name)) {
      errors[`ingredients.${index}.name`] = '候補から正式名称を選択するか、正式名称をそのまま入力してください。';
    }
    if (!item.amount.trim()) errors[`ingredients.${index}.amount`] = '量を入力してください。';
    data.ingredients.push({ name: item.name, amount: item.amount.trim() });
  });

  input.seasonings.forEach((item, index) => {
    if (!item.group && !item.name.trim() && !item.amount.trim()) return;
    if (!seasoningNames.has(item.name)) {
      errors[`seasonings.${index}.name`] = '候補から正式名称を選択するか、正式名称をそのまま入力してください。';
    }
    if (!item.amount.trim()) errors[`seasonings.${index}.amount`] = '量を入力してください。';
    if (!/^[A-Z]?$/.test(item.group)) errors[`seasonings.${index}.group`] = 'なし、またはA〜Zを選択してください。';
    data.seasonings.push({ group: item.group, name: item.name, amount: item.amount.trim() });
  });

  data.steps = input.steps.map((text) => text.trim()).filter(Boolean);
  if (!data.steps.length) errors.steps = '手順を1件以上入力してください。';
  return { data, errors };
}
