// All tools share the site's existing section window, history and focus handling.
(() => {
  const nav = document.getElementById('sectionNav');
  const dialog = document.getElementById('sectionWindow');
  const pane = document.getElementById('sectionWindowBody');
  if (!nav || !dialog || !pane) return;

  // The short captions are for the six-column mobile dock. The full title
  // remains available to screen readers and on hover at every width.
  const destinations = [
    ['chat',           'Чат',            'Чат'],
    ['library',        'Библиотека',     'Полка'],
    ['gallery',        'Галерея',        'Фото'],
    ['events',         'События',        'События'],
    ['help',           'Помощь',         'Помощь'],
    ['birthdays',      'Дни рождения',   'Дни рожд.'],
    ['challenges',     'Челленджи',      'Вызовы'],
    ['wishlists',      'Виш-листы',      'Желания'],
    ['fund',           'Фонд',           'Фонд'],
    ['receipts',       'Чеки',           'Чеки'],
  ];
  const links = new Map();
  for (const [id, label, compact] of destinations) {
    const section = document.getElementById(id);
    if (!section) continue;
    const link = document.createElement('a');
    const full = section.dataset.sectionTitle || label;
    link.href = '#' + id;
    link.title = full;
    link.setAttribute('aria-label', full);
    link.setAttribute('aria-controls', dialog.id);
    link.setAttribute('aria-haspopup', 'dialog');
    const active = !dialog.hidden && pane.dataset.openSection === id;
    link.setAttribute('aria-expanded', String(active));
    if (active) link.setAttribute('aria-current', 'location');
    if (window.dfIcon) link.innerHTML = window.dfIcon(id);
    for (const [style, caption] of [['nav-label',label], ['nav-mobile-label',compact]]) {
      const span = document.createElement('span');
      span.className = style;
      span.textContent = caption;
      span.setAttribute('aria-hidden', 'true');
      link.append(span);
    }
    links.set(id, link);
  }
  // Keep the five everyday destinations immediately visible. Group the rest
  // in a Windows-style Start panel without changing their routes.
  const primary = ['chat', 'library', 'gallery', 'events', 'help'];
  const groups = [
    ['Друзья', ['birthdays', 'challenges', 'wishlists']],
    ['Общие расходы', ['fund', 'receipts']],
  ];
  const start = document.createElement('button');
  start.type = 'button'; start.id = 'clubStart';
  start.setAttribute('aria-expanded', 'false');
  start.setAttribute('aria-controls', 'clubStartPanel');
  start.innerHTML = '<span class="start-symbol" aria-hidden="true">▦</span><span>Ещё</span>';
  const panel = document.createElement('div');
  panel.id = 'clubStartPanel'; panel.hidden = true;
  const heading = document.createElement('div'); heading.className = 'start-heading';
  heading.textContent = 'Программы клуба'; panel.append(heading);
  for (const [title, ids] of groups) {
    const group = document.createElement('div'); group.className = 'start-group';
    const label = document.createElement('h3'); label.textContent = title;
    group.append(label, ...ids.map(id => links.get(id)).filter(Boolean)); panel.append(group);
  }
  function toggleStart(open, restore = false) {
    panel.hidden = !open; start.setAttribute('aria-expanded', String(open));
    if (restore) start.focus();
  }
  start.addEventListener('click', () => toggleStart(panel.hidden));
  panel.addEventListener('click', event => { if (event.target.closest('a')) toggleStart(false); });
  document.addEventListener('click', event => { if (!panel.hidden && !nav.contains(event.target)) toggleStart(false); });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !panel.hidden) { event.preventDefault(); toggleStart(false, true); }
  });
  new MutationObserver(() => { if (!dialog.hidden) toggleStart(false); }).observe(dialog, {attributes:true,attributeFilter:['hidden']});
  nav.replaceChildren(...primary.map(id => links.get(id)).filter(Boolean), start, panel);
  nav.classList.add('club-tools');

  // Apartment hotspots and other home-screen shortcuts take exactly the same
  // route as clicking a toolbar link, including the club's sign-in gate.
  window.dfOpen = id => {
    const link = links.get(id);
    if (!link || document.getElementById('gate')?.hidden === false) return false;
    const room = document.getElementById('homeVisit');
    if (room?.open) room.close();
    link.click();
    return !dialog.hidden && pane.dataset.openSection === id;
  };
})();
