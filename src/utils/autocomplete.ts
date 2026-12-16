import type { NameMasterItem } from '../types';
import { findNames } from './search';

let nextId = 0;

// 候補は通常のボタン。タップ、Tab、上下キー、Enterで選択できる。
export function attachAutocomplete(input: HTMLInputElement, master: NameMasterItem[]) {
  const box = document.createElement('div');
  box.className = 'autocomplete';
  input.before(box);
  box.append(input);
  const suggestions = document.createElement('div');
  suggestions.id = `suggestions-${++nextId}`;
  suggestions.className = 'suggestions';
  suggestions.setAttribute('role', 'group');
  suggestions.setAttribute('aria-label', '名称の候補');
  suggestions.hidden = true;
  box.append(suggestions);
  input.autocomplete = 'off';
  input.spellcheck = false;
  input.setAttribute('aria-controls', suggestions.id);
  input.setAttribute('aria-expanded', 'false');

  function close() {
    suggestions.hidden = true;
    input.setAttribute('aria-expanded', 'false');
  }

  function show() {
    const matches = findNames(master, input.value);
    suggestions.replaceChildren();
    for (const item of matches) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = item.name;
      button.addEventListener('click', () => {
        input.value = item.name;
        input.dispatchEvent(new Event('input', { bubbles: true }));
        input.focus();
        close();
      });
      suggestions.append(button);
    }
    if (!matches.length) {
      const message = document.createElement('p');
      message.textContent = '候補がありません。名称マスタへの追加が必要です。';
      suggestions.append(message);
    }
    suggestions.hidden = false;
    input.setAttribute('aria-expanded', 'true');
  }

  input.addEventListener('focus', show);
  input.addEventListener('input', show);
  // Safariではボタンへのタップでfocusoutだけが先に起きることがある。
  // 入力欄のフォーカスを保ち、候補のclickが届く前に閉じるのを防ぐ。
  suggestions.addEventListener('pointerdown', (event) => {
    if (event.target instanceof Element && event.target.closest('button')) event.preventDefault();
  });
  box.addEventListener('focusout', (event) => {
    if (!(event.relatedTarget instanceof Node) || !box.contains(event.relatedTarget)) close();
  });
  box.addEventListener('keydown', (event) => {
    if (event.isComposing) return;
    if (event.key === 'Escape') {
      input.focus();
      close();
      event.preventDefault();
      return;
    }
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    event.preventDefault();
    if (suggestions.hidden) show();
    const buttons = Array.from(suggestions.querySelectorAll('button'));
    const index = buttons.indexOf(document.activeElement as HTMLButtonElement);
    if (event.key === 'ArrowDown') buttons[(index + 1) % buttons.length]?.focus();
    else if (index > 0) buttons[index - 1]?.focus();
    else if (index === 0) input.focus();
    else buttons.at(-1)?.focus();
  });
}
