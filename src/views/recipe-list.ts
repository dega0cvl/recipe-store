import type { Recipe } from '../types';
import { recipeMatches } from '../utils/search';

export function renderRecipeList(recipes: Recipe[], query: string, actions: {
  onNew: () => void;
  onOpen: (recipe: Recipe) => void;
  onRefresh: () => void;
  onSearch: (query: string) => void;
}): HTMLElement {
  const section = document.createElement('section');
  section.innerHTML = `
    <div class="screen-heading"><h1>レシピ一覧</h1><button type="button" class="primary" data-new>新規登録</button></div>
    <label for="recipe-search">レシピを検索</label>
    <input id="recipe-search" type="search" placeholder="レシピ名・食材・調味料・手順" autocomplete="off" />
    <div class="list-toolbar"><p data-count role="status"></p><button type="button" data-refresh>再読み込み</button></div>
    <ul class="recipe-list"></ul><p class="empty-state" data-empty hidden></p>
  `;
  const input = section.querySelector<HTMLInputElement>('input')!;
  const list = section.querySelector<HTMLUListElement>('ul')!;
  const count = section.querySelector<HTMLElement>('[data-count]')!;
  const empty = section.querySelector<HTMLElement>('[data-empty]')!;
  input.value = query;

  function updateResults() {
    const filtered = recipes.filter((recipe) => recipeMatches(recipe, input.value));
    count.textContent = `${filtered.length}件 / 全${recipes.length}件`;
    list.replaceChildren();
    for (const recipe of filtered) {
      const item = document.createElement('li');
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = recipe.title;
      button.addEventListener('click', () => actions.onOpen(recipe));
      item.append(button);
      list.append(item);
    }
    empty.hidden = filtered.length > 0;
    empty.textContent = recipes.length
      ? '該当するレシピがありません。別の言葉で検索してください。'
      : 'まだレシピがありません。「新規登録」から追加してください。';
  }

  input.addEventListener('input', () => {
    actions.onSearch(input.value);
    updateResults();
  });
  section.querySelector('[data-new]')!.addEventListener('click', actions.onNew);
  section.querySelector('[data-refresh]')!.addEventListener('click', actions.onRefresh);
  updateResults();
  return section;
}
