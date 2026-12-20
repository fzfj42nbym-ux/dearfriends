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
    ['sticker-studio', 'Стикеры',        'Стикеры'],
    ['fund',           'Фонд',           'Фонд'],
    ['receipts',       'Чеки',           'Чеки'],
    ['club-room',      'Комната',        'Комната']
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
  nav.replaceChildren(...links.values());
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
