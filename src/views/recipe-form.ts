import { INGREDIENT_MASTER } from '../masters/ingredients';
import { SEASONING_MASTER } from '../masters/seasonings';
import type { Ingredient, Recipe, RecipeData, Seasoning } from '../types';
import { attachAutocomplete } from '../utils/autocomplete';
import { errorMessage } from '../utils/errors';
import { validateRecipe } from '../utils/validation';

type Control = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;
type Field = { element: HTMLDivElement; control: Control; error: HTMLParagraphElement };
let nextFieldId = 0;

function field(labelText: string, control: Control, value: string): Field {
  const element = document.createElement('div');
  element.className = 'field';
  const label = document.createElement('label');
  label.textContent = labelText;
  control.id = `field-${++nextFieldId}`;
  label.htmlFor = control.id;
  control.value = value;
  const error = document.createElement('p');
  error.id = `${control.id}-error`;
  error.className = 'field-error';
  error.hidden = true;
  control.setAttribute('aria-describedby', error.id);
  control.addEventListener('input', () => {
    control.removeAttribute('aria-invalid');
    error.hidden = true;
  });
  element.append(label, control, error);
  return { element, control, error };
}

export function renderRecipeForm(recipe: Recipe | undefined, actions: {
  onSave: (data: RecipeData) => Promise<void>;
  onCancel: () => void;
  onDirtyChange: (dirty: boolean) => void;
  onBusyChange: (busy: boolean) => void;
}): HTMLElement {
  const section = document.createElement('section');
  section.innerHTML = `
    <h1></h1>
    <p class="hint">名称は候補から選ぶか、正式名称を入力してください。量は「大さじ2」「適量」など自由に記入できます。</p>
    <form novalidate>
      <fieldset class="form-fields">
        <div data-title></div>
        <section><h2>食材</h2><div data-ingredients></div><button type="button" data-add-ingredient>食材を追加</button></section>
        <section><h2>調味料</h2><div data-seasonings></div><button type="button" data-add-seasoning>調味料を追加</button></section>
        <section><h2>手順</h2><div data-steps></div><p class="field-error" data-steps-error hidden></p><button type="button" data-add-step>手順を追加</button></section>
        <p class="hint">完全に空の行は保存時に除外されます。食材・調味料は0件でも保存できます。</p>
        <p class="error" role="alert" data-error hidden></p>
        <div class="actions"><button type="submit" class="primary">保存</button><button type="button" data-cancel>キャンセル</button></div>
      </fieldset>
    </form>
  `;
  section.querySelector('h1')!.textContent = recipe ? 'レシピを編集' : 'レシピを登録';
  const form = section.querySelector('form')!;
  const fieldset = section.querySelector('fieldset')!;
  const summary = section.querySelector<HTMLElement>('[data-error]')!;
  const stepsError = section.querySelector<HTMLElement>('[data-steps-error]')!;
  const saveButton = section.querySelector<HTMLButtonElement>('[type="submit"]')!;
  const title = field('レシピ名', document.createElement('input'), recipe?.title ?? '');
  section.querySelector('[data-title]')!.append(title.element);

  const ingredientRows: { element: HTMLElement; name: Field; amount: Field }[] = [];
  const seasoningRows: { element: HTMLElement; group: Field; name: Field; amount: Field }[] = [];
  const stepRows: { element: HTMLElement; text: Field }[] = [];
  let dirty = false;
  let busy = false;

  function markDirty() {
    dirty = true;
    actions.onDirtyChange(true);
  }

  function removeButton(label: string, remove: () => void): HTMLButtonElement {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = '削除';
    button.className = 'remove-row';
    button.setAttribute('aria-label', label);
    button.addEventListener('click', () => {
      remove();
      markDirty();
    });
    return button;
  }

  function addIngredient(value: Ingredient = { name: '', amount: '' }) {
    const element = document.createElement('div');
    element.className = 'item-row ingredient-row';
    const name = field('食材名', document.createElement('input'), value.name);
    const amount = field('量', document.createElement('input'), value.amount);
    const row = { element, name, amount };
    ingredientRows.push(row);
    element.append(name.element, amount.element, removeButton('食材の行を削除', () => {
      ingredientRows.splice(ingredientRows.indexOf(row), 1);
      element.remove();
    }));
    section.querySelector('[data-ingredients]')!.append(element);
    attachAutocomplete(name.control as HTMLInputElement, INGREDIENT_MASTER);
    return name.control;
  }

  function addSeasoning(value: Seasoning = { group: '', name: '', amount: '' }) {
    const element = document.createElement('div');
    element.className = 'item-row seasoning-row';
    const select = document.createElement('select');
    for (const value of ['', ...'ABCDEFGHIJKLMNOPQRSTUVWXYZ']) {
      const option = document.createElement('option');
      option.value = value;
      option.textContent = value || 'なし';
      select.append(option);
    }
    const group = field('グループ', select, value.group);
    const name = field('調味料名', document.createElement('input'), value.name);
    const amount = field('量', document.createElement('input'), value.amount);
    const row = { element, group, name, amount };
    seasoningRows.push(row);
    element.append(group.element, name.element, amount.element, removeButton('調味料の行を削除', () => {
      seasoningRows.splice(seasoningRows.indexOf(row), 1);
      element.remove();
    }));
    section.querySelector('[data-seasonings]')!.append(element);
    attachAutocomplete(name.control as HTMLInputElement, SEASONING_MASTER);
    return name.control;
  }

  function renumberSteps() {
    stepRows.forEach((row, index) => {
      row.element.querySelector('label')!.textContent = `手順 ${index + 1}`;
      row.element.querySelector('button')!.setAttribute('aria-label', `手順${index + 1}を削除`);
    });
  }

  function addStep(value = '') {
    const element = document.createElement('div');
    element.className = 'item-row step-row';
    const textarea = document.createElement('textarea');
    textarea.rows = 3;
    const text = field('手順', textarea, value);
    const row = { element, text };
    stepRows.push(row);
    element.append(text.element, removeButton('手順を削除', () => {
      stepRows.splice(stepRows.indexOf(row), 1);
      element.remove();
      renumberSteps();
    }));
    section.querySelector('[data-steps]')!.append(element);
    renumberSteps();
    return text.control;
  }

  (recipe?.ingredients ?? [{ name: '', amount: '' }]).forEach(addIngredient);
  (recipe?.seasonings ?? [{ group: '', name: '', amount: '' }]).forEach(addSeasoning);
  (recipe?.steps ?? ['']).forEach(addStep);
  form.addEventListener('input', markDirty);
  form.addEventListener('change', markDirty);
  section.querySelector('[data-add-ingredient]')!.addEventListener('click', () => { addIngredient().focus(); markDirty(); });
  section.querySelector('[data-add-seasoning]')!.addEventListener('click', () => { addSeasoning().focus(); markDirty(); });
  section.querySelector('[data-add-step]')!.addEventListener('click', () => { addStep().focus(); markDirty(); });
  section.querySelector('[data-cancel]')!.addEventListener('click', () => {
    if (!busy && (!dirty || confirm('入力内容を破棄して戻りますか？'))) actions.onCancel();
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (busy) return;
    const fields = new Map<string, Field>([['title', title]]);
    ingredientRows.forEach((row, index) => {
      fields.set(`ingredients.${index}.name`, row.name);
      fields.set(`ingredients.${index}.amount`, row.amount);
    });
    seasoningRows.forEach((row, index) => {
      fields.set(`seasonings.${index}.group`, row.group);
      fields.set(`seasonings.${index}.name`, row.name);
      fields.set(`seasonings.${index}.amount`, row.amount);
    });
    for (const field of fields.values()) {
      field.error.hidden = true;
      field.control.removeAttribute('aria-invalid');
    }
    stepRows.forEach((row) => {
      row.text.error.hidden = true;
      row.text.control.removeAttribute('aria-invalid');
    });
    summary.hidden = true;
    stepsError.hidden = true;
    const { data, errors } = validateRecipe({
      title: title.control.value,
      ingredients: ingredientRows.map((row) => ({ name: row.name.control.value, amount: row.amount.control.value })),
      seasonings: seasoningRows.map((row) => ({ group: row.group.control.value, name: row.name.control.value, amount: row.amount.control.value })),
      steps: stepRows.map((row) => row.text.control.value),
    });

    let firstInvalid: Control | undefined;
    for (const [key, message] of Object.entries(errors)) {
      const target = fields.get(key);
      if (!target) continue;
      target.error.textContent = message;
      target.error.hidden = false;
      target.control.setAttribute('aria-invalid', 'true');
      firstInvalid ??= target.control;
    }
    if (errors.steps) {
      const row = stepRows[0];
      if (row) {
        row.text.error.textContent = errors.steps;
        row.text.error.hidden = false;
        row.text.control.setAttribute('aria-invalid', 'true');
        firstInvalid ??= row.text.control;
      } else {
        stepsError.textContent = errors.steps;
        stepsError.hidden = false;
      }
    }
    if (Object.keys(errors).length) {
      summary.textContent = '入力内容を確認してください。各項目に修正理由を表示しています。';
      summary.hidden = false;
      (firstInvalid ?? section.querySelector<HTMLButtonElement>('[data-add-step]'))?.focus();
      return;
    }

    busy = true;
    actions.onBusyChange(true);
    fieldset.disabled = true;
    form.setAttribute('aria-busy', 'true');
    saveButton.textContent = '保存中…';
    try {
      await actions.onSave(data);
    } catch (cause) {
      summary.textContent = errorMessage(cause);
      summary.hidden = false;
      summary.scrollIntoView({ block: 'nearest' });
    } finally {
      busy = false;
      actions.onBusyChange(false);
      fieldset.disabled = false;
      form.removeAttribute('aria-busy');
      saveButton.textContent = '保存';
    }
  });
  return section;
}
