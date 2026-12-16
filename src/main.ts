import { registerSW } from 'virtual:pwa-register';
import { restoreOrCreateUser } from './auth';
import { checkAccessAndLoadRecipes, createRecipe, deleteRecipe, newRecipeId, updateRecipe } from './recipes';
import type { Recipe } from './types';
import { errorMessage, isPermissionDenied } from './utils/errors';
import { renderRecipeList } from './views/recipe-list';
import { renderRecipeDetail } from './views/recipe-detail';
import { renderRecipeForm } from './views/recipe-form';
import './style.css';

const app = document.querySelector<HTMLElement>('#app')!;
const updateNotice = document.querySelector<HTMLElement>('#update-notice')!;
const updateButton = document.querySelector<HTMLButtonElement>('#update-app')!;
const networkStatus = document.querySelector<HTMLElement>('#network-status')!;
let recipes: Recipe[] = [];
let currentUid = '';
let searchQuery = '';
let loading = false;
let formDirty = false;
let operationPending = false;

function setBusy(busy: boolean) {
  operationPending = busy;
  updateButton.disabled = busy;
}

function show(screen: HTMLElement) {
  formDirty = false;
  app.replaceChildren(screen);
  app.setAttribute('aria-busy', 'false');
  app.focus({ preventScroll: true });
  window.scrollTo(0, 0);
}

function showList() {
  document.title = 'レシピ';
  show(renderRecipeList(recipes, searchQuery, {
    onNew: () => showForm(),
    onOpen: showDetail,
    onRefresh: () => { void start(); },
    onSearch: (value) => { searchQuery = value; },
  }));
}

function showDetail(recipe: Recipe) {
  document.title = `${recipe.title} | レシピ`;
  show(renderRecipeDetail(recipe, {
    onBack: showList,
    onEdit: () => showForm(recipe),
    onBusyChange: setBusy,
    onDelete: async () => {
      await deleteRecipe(recipe.id);
      recipes = recipes.filter((item) => item.id !== recipe.id);
      showList();
    },
  }));
}

function showForm(recipe?: Recipe) {
  document.title = `${recipe ? '編集' : '登録'} | レシピ`;
  const id = recipe?.id ?? newRecipeId();
  show(renderRecipeForm(recipe, {
    onCancel: () => recipe ? showDetail(recipe) : showList(),
    onDirtyChange: (dirty) => { formDirty = dirty; },
    onBusyChange: setBusy,
    onSave: async (data) => {
      const saved = recipe ? await updateRecipe(id, data) : await createRecipe(id, data);
      const index = recipes.findIndex((item) => item.id === id);
      if (index === -1) recipes.push(saved);
      else recipes[index] = saved;
      showDetail(saved);
    },
  }));
}

function appendUid(section: HTMLElement) {
  const label = document.createElement('label');
  label.htmlFor = 'device-uid';
  label.textContent = 'このブラウザのUID';
  const uid = document.createElement('input');
  uid.id = 'device-uid';
  uid.className = 'uid';
  uid.readOnly = true;
  uid.value = currentUid;
  const copy = document.createElement('button');
  copy.type = 'button';
  copy.textContent = 'UIDをコピー';
  const status = document.createElement('p');
  status.setAttribute('role', 'status');
  copy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(currentUid);
      status.textContent = 'UIDをコピーしました。';
    } catch {
      uid.focus();
      uid.select();
      uid.setSelectionRange(0, uid.value.length);
      status.textContent = '自動コピーできませんでした。選択されたUIDを長押し、またはコピー操作でコピーしてください。';
    }
  });
  section.append(label, uid, copy, status);
}

function showAccessError(cause: unknown) {
  const denied = isPermissionDenied(cause);
  const section = document.createElement('section');
  section.className = 'access-screen';
  const heading = document.createElement('h1');
  heading.textContent = denied ? 'この端末は未登録です' : '接続・設定を確認してください';
  const message = document.createElement('p');
  message.setAttribute('role', 'alert');
  message.textContent = denied
    ? 'このブラウザのUIDを管理者が登録すると、レシピを利用できます。登録済みの場合はアクセス権限が取り消されている可能性があります。'
    : errorMessage(cause);
  section.append(heading, message);
  if (currentUid) appendUid(section);
  const retry = document.createElement('button');
  retry.type = 'button';
  retry.className = 'primary';
  retry.textContent = denied ? 'アクセス権限を再確認' : '再試行';
  retry.addEventListener('click', () => { void start(); });
  section.append(retry);
  show(section);
}

async function start() {
  if (loading) return;
  loading = true;
  setBusy(true);
  app.setAttribute('aria-busy', 'true');
  const status = document.createElement('p');
  status.setAttribute('role', 'status');
  status.textContent = '認証状態とアクセス権限を確認しています…';
  app.replaceChildren(status);
  try {
    if (!navigator.onLine) throw new Error('オフラインです。インターネットに接続してから再試行してください。');
    const user = await restoreOrCreateUser();
    currentUid = user.uid;
    recipes = await checkAccessAndLoadRecipes();
    showList();
  } catch (cause) {
    recipes = [];
    showAccessError(cause);
  } finally {
    loading = false;
    setBusy(false);
    app.setAttribute('aria-busy', 'false');
  }
}

function updateNetworkStatus() {
  networkStatus.hidden = navigator.onLine;
}
window.addEventListener('online', updateNetworkStatus);
window.addEventListener('offline', updateNetworkStatus);
window.addEventListener('beforeunload', (event) => {
  if (formDirty || operationPending) {
    event.preventDefault();
    event.returnValue = '';
  }
});
updateNetworkStatus();

const updateSW = registerSW({
  onNeedRefresh() { updateNotice.hidden = false; },
  onRegisterError(error: unknown) {
    console.warn('Service Workerの登録に失敗しました。', error);
  },
});
updateButton.addEventListener('click', async () => {
  if (operationPending) return;
  if (formDirty && !confirm('未保存の入力を破棄してアプリを更新しますか？')) return;
  const wasDirty = formDirty;
  formDirty = false;
  updateButton.disabled = true;
  try {
    await updateSW(true);
  } catch {
    formDirty = wasDirty;
    updateButton.disabled = false;
    alert('アプリを更新できませんでした。通信状態を確認して再試行してください。');
  }
});

void start();
