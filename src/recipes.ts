import { collection, deleteDoc, doc, getDocs, setDoc, updateDoc } from 'firebase/firestore/lite';
import { getFirebase } from './firebase';
import type { Recipe, RecipeData } from './types';

function recipesCollection() {
  return collection(getFirebase().db, 'recipes');
}

function requireOnline() {
  if (!navigator.onLine) throw new Error('オフラインです。インターネットに接続してから再試行してください。');
}

// Lite の getDocs は必ずサーバーから読む。空のコレクションでも認可される。
// 全件取得を権限確認に兼用し、確認用ドキュメントや重複した読み取りを増やさない。
export async function checkAccessAndLoadRecipes(): Promise<Recipe[]> {
  requireOnline();
  const snapshot = await getDocs(recipesCollection());
  return snapshot.docs.map((document) => {
    const data = document.data();
    const hasNameAndAmount = (value: unknown) => value !== null && typeof value === 'object'
      && 'name' in value && typeof value.name === 'string'
      && 'amount' in value && typeof value.amount === 'string';
    // マスタ変更前の正式名称は閲覧可能にする。構造だけを確認する。
    if (typeof data.title !== 'string'
      || !Array.isArray(data.ingredients) || !data.ingredients.every(hasNameAndAmount)
      || !Array.isArray(data.seasonings) || !data.seasonings.every((item: unknown) =>
        hasNameAndAmount(item) && item !== null && typeof item === 'object'
        && 'group' in item && typeof item.group === 'string' && /^[A-Z]?$/.test(item.group))
      || !Array.isArray(data.steps) || !data.steps.every((step: unknown) => typeof step === 'string')) {
      throw new Error(`レシピ ${document.id} のデータ形式が不正です。Firebase Consoleで確認してください。`);
    }
    return {
      id: document.id, title: data.title, ingredients: data.ingredients,
      seasonings: data.seasonings, steps: data.steps,
    };
  });
}

export function newRecipeId(): string {
  return doc(recipesCollection()).id;
}

export async function createRecipe(id: string, data: RecipeData): Promise<Recipe> {
  requireOnline();
  // フォーム内の再試行では同じIDを使い、応答喪失時の重複登録を避ける。
  await setDoc(doc(recipesCollection(), id), data);
  return { ...data, id };
}

export async function updateRecipe(id: string, data: RecipeData): Promise<Recipe> {
  requireOnline();
  // 別端末ですでに削除されたレシピを復活させない。
  await updateDoc(doc(recipesCollection(), id), data);
  return { ...data, id };
}

export async function deleteRecipe(id: string): Promise<void> {
  requireOnline();
  await deleteDoc(doc(recipesCollection(), id));
}
