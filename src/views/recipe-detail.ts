import type { Ingredient, Recipe } from '../types';
import { errorMessage } from '../utils/errors';

function ingredientList(items: Ingredient[]): HTMLDListElement {
  const list = document.createElement('dl');
  list.className = 'amount-list';
  for (const item of items) {
    const row = document.createElement('div');
    const name = document.createElement('dt');
    const amount = document.createElement('dd');
    name.textContent = item.name;
    amount.textContent = item.amount;
    row.append(name, amount);
    list.append(row);
  }
  return list;
}

export function renderRecipeDetail(recipe: Recipe, actions: {
  onBack: () => void;
  onEdit: () => void;
  onDelete: () => Promise<void>;
  onBusyChange: (busy: boolean) => void;
}): HTMLElement {
  const section = document.createElement('section');
  section.className = 'recipe-detail';
  section.innerHTML = `
    <button type="button" data-back>一覧へ戻る</button>
    <h1></h1>
    <section><h2>食材</h2><div data-ingredients></div></section>
    <section><h2>調味料</h2><div data-seasonings></div></section>
    <section><h2>手順</h2><ol class="steps"></ol></section>
    <p class="error" role="alert" data-error hidden></p>
    <div class="actions"><button type="button" class="primary" data-edit>編集</button><button type="button" class="danger" data-delete>削除</button></div>
  `;
  section.querySelector('h1')!.textContent = recipe.title;
  const ingredients = section.querySelector<HTMLElement>('[data-ingredients]')!;
  if (recipe.ingredients.length) ingredients.append(ingredientList(recipe.ingredients));
  else ingredients.textContent = 'なし';
  const seasonings = section.querySelector<HTMLElement>('[data-seasonings]')!;
  const groups = [...new Set(recipe.seasonings.map((item) => item.group))];
  // 英字を昇順にし、グループなしを必ず最後に置く。
  groups.sort((a, b) => a === b ? 0 : a === '' ? 1 : b === '' ? -1 : a < b ? -1 : 1);
  for (const group of groups) {
    const heading = document.createElement('h3');
    heading.textContent = group ? `グループ ${group}` : 'グループなし';
    seasonings.append(heading, ingredientList(recipe.seasonings.filter((item) => item.group === group)));
  }
  if (!groups.length) seasonings.textContent = 'なし';
  const steps = section.querySelector('ol')!;
  for (const step of recipe.steps) {
    const item = document.createElement('li');
    item.textContent = step;
    steps.append(item);
  }

  section.querySelector('[data-back]')!.addEventListener('click', actions.onBack);
  section.querySelector('[data-edit]')!.addEventListener('click', actions.onEdit);
  const deleteButton = section.querySelector<HTMLButtonElement>('[data-delete]')!;
  const error = section.querySelector<HTMLElement>('[data-error]')!;
  let busy = false;
  deleteButton.addEventListener('click', async () => {
    if (busy || !confirm(`「${recipe.title}」を削除しますか？この操作は取り消せません。`)) return;
    busy = true;
    actions.onBusyChange(true);
    section.querySelectorAll('button').forEach((button) => { button.disabled = true; });
    deleteButton.textContent = '削除中…';
    error.hidden = true;
    try {
      await actions.onDelete();
    } catch (cause) {
      error.textContent = errorMessage(cause);
      error.hidden = false;
    } finally {
      busy = false;
      actions.onBusyChange(false);
      section.querySelectorAll('button').forEach((button) => { button.disabled = false; });
      deleteButton.textContent = '削除';
    }
  });
  return section;
}
