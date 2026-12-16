export type Ingredient = { name: string; amount: string };
export type Seasoning = { group: string; name: string; amount: string };
export type Recipe = {
  id: string;
  title: string;
  ingredients: Ingredient[];
  seasonings: Seasoning[];
  steps: string[];
};
export type RecipeData = Omit<Recipe, 'id'>;
export type NameMasterItem = { name: string; aliases: string[] };
