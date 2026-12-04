// TODO管理アプリ。データは端末内（localStorage）だけに保存する。
(() => {
  const KEY = 'todo-pwa:v1';
  const FILTER_KEY = 'todo-pwa:filter';

  const $ = (id) => document.getElementById(id);
  const listEl = $('list');
  const emptyEl = $('empty');
  const summaryEl = $('summary');
  const clearBtn = $('clear-done');
  const form = $('add-form');
  const input = $('add-input');

  const load = (key, fallback) => {
    try {
      const v = localStorage.getItem(key);
      return v === null ? fallback : JSON.parse(v);
    } catch { return fallback; }
  };
  const save = (key, value) => {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* 保存できない環境では無視 */ }
  };

  let todos = load(KEY, []);
  if (!Array.isArray(todos)) todos = [];
  let filter = load(FILTER_KEY, 'active');
  if (!['active', 'done', 'all'].includes(filter)) filter = 'active';
  let editingId = null;

  const persist = () => save(KEY, todos);
  const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  function add(title) {
    const t = title.trim();
    if (!t) return;
    todos.unshift({ id: newId(), title: t, done: false, createdAt: Date.now() });
    persist();
    if (filter === 'done') setFilter('active');
    render();
  }
  function toggle(id) {
    const t = todos.find((x) => x.id === id);
    if (!t) return;
    t.done = !t.done;
    t.doneAt = t.done ? Date.now() : undefined;
    persist(); render();
  }
  function remove(id) {
    todos = todos.filter((x) => x.id !== id);
    persist(); render();
  }
  function rename(id, title) {
    const t = todos.find((x) => x.id === id);
    const v = title.trim();
    if (t && v) { t.title = v; persist(); }
    editingId = null; render();
  }
  function clearDone() {
    const n = todos.filter((x) => x.done).length;
    if (!n || !confirm(`完了した${n}件を削除しますか？`)) return;
    todos = todos.filter((x) => !x.done);
    persist(); render();
  }
  function setFilter(f) {
    filter = f; save(FILTER_KEY, f); render();
  }

  function render() {
    const active = todos.filter((x) => !x.done).length;
    const done = todos.length - active;
    summaryEl.textContent = todos.length ? `未完了 ${active}件 ・ 完了 ${done}件` : '';

    document.querySelectorAll('.filters button').forEach((b) => {
      b.setAttribute('aria-selected', String(b.dataset.filter === filter));
    });

    const shown = todos.filter((x) => filter === 'all' || (filter === 'done' ? x.done : !x.done));
    listEl.replaceChildren(...shown.map(renderItem));

    emptyEl.hidden = shown.length > 0;
    emptyEl.textContent = todos.length === 0
      ? 'まだTODOがありません。上の欄から追加してください。'
      : filter === 'done' ? '完了したTODOはありません。' : 'すべて完了しています。';
    clearBtn.hidden = done === 0;

    if (editingId) {
      const ed = listEl.querySelector('.title-input');
      if (ed) { ed.focus(); ed.setSelectionRange(ed.value.length, ed.value.length); }
    }
  }

  function renderItem(t) {
    const li = document.createElement('li');
    li.className = 'item' + (t.done ? ' done' : '');

    const check = document.createElement('button');
    check.type = 'button';
    check.className = 'check';
    check.setAttribute('aria-label', t.done ? '未完了に戻す' : '完了にする');
    check.textContent = t.done ? '✓' : '';
    check.addEventListener('click', () => toggle(t.id));
    li.append(check);

    if (editingId === t.id) {
      const ed = document.createElement('input');
      ed.className = 'title-input';
      ed.value = t.title;
      ed.maxLength = 200;
      ed.enterKeyHint = 'done';
      let finished = false;
      const finish = (ok) => { if (finished) return; finished = true; ok ? rename(t.id, ed.value) : (editingId = null, render()); };
      ed.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); finish(true); }
        if (e.key === 'Escape') finish(false);
      });
      ed.addEventListener('blur', () => finish(true));
      li.append(ed);
    } else {
      const title = document.createElement('span');
      title.className = 'title';
      title.textContent = t.title;
      title.title = 'タップして編集';
      title.addEventListener('click', () => { editingId = t.id; render(); });
      li.append(title);
    }

    const del = document.createElement('button');
    del.type = 'button';
    del.className = 'del';
    del.setAttribute('aria-label', '削除');
    del.textContent = '×';
    del.addEventListener('click', () => remove(t.id));
    li.append(del);
    return li;
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    add(input.value);
    input.value = '';
    input.focus();
  });
  document.querySelectorAll('.filters button').forEach((b) => {
    b.addEventListener('click', () => setFilter(b.dataset.filter));
  });
  clearBtn.addEventListener('click', clearDone);

  render();

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('sw.js').catch(() => {});
    });
  }
})();
