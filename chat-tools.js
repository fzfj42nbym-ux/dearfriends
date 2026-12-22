/* The existing chat filter owns message visibility and access checks. These
   controls operate only on the already rendered, visible conversation. */
(() => {
  const byId = id => document.getElementById(id);
  const log = byId('msgrMsgs'), bar = byId('chatSearchRow');
  if (!log || !bar || window.chatTools) return;
  const input = byId('chatSearch'), toggle = byId('chatFind'), close = byId('chatSearchClose');
  bar.setAttribute('role','search');
  input.placeholder = 'Поиск в чате';
  input.autocomplete = 'off';
  input.enterKeyHint = 'search';
  toggle.setAttribute('aria-controls',bar.id);
  toggle.setAttribute('aria-expanded','false');
  function arrow(label, direction) {
    const button = document.createElement('button');
    button.type = 'button';
    button.title = label;
    button.setAttribute('aria-label',label);
    button.className = 'mini chat-arrow ' + direction;
    button.innerHTML = '<svg aria-hidden="true" viewBox="0 0 20 20" width="20" height="20"><path fill="currentColor" d="M8 5h4v2h2v2h2v2h2v3h-3v-2h-2v-2h-2V8H9v2H7v2H5v2H2v-3h2V9h2V7h2z"/></svg>';
    return button;
  }
  const older = arrow('Предыдущее совпадение','up');
  const newer = arrow('Следующее совпадение','down');
  const count = document.createElement('span');
  count.id = 'chatMatchCount';
  count.setAttribute('role','status');
  count.setAttribute('aria-atomic','true');
  close.before(count,older,newer);

  const dock = document.createElement('div');
  dock.className = 'chat-jump';
  log.after(dock);
  const jump = arrow('К последним сообщениям','down');
  jump.hidden = true;
  dock.append(jump);
  const badge = document.createElement('span');
  jump.append(badge);
  let newest, incoming = 0, hits = [], selected = 0, lastQuery = '';
  let anchor = null;

  function trackPosition() {
    if (!log.clientHeight) return;
    const atEnd = log.scrollHeight - log.clientHeight - log.scrollTop < 60;
    if (atEnd) incoming = 0;
    jump.hidden = atEnd || !!input.value.trim();
    const label = incoming > 99 ? '99+' : String(incoming || '');
    if (badge.textContent !== label) {
      badge.textContent = label;
      jump.setAttribute('aria-label', incoming ? 'К последним сообщениям. Новых: ' + incoming : jump.title);
    }
    anchor = null;
    if (!jump.hidden) {
      // Keep the first visible message in place as the rolling page fills up.
      const top = log.getBoundingClientRect().top;
      for (const row of log.children) {
        if (!row.dataset.messageId) continue;
        const bounds = row.getBoundingClientRect();
        if (bounds.bottom > top) {
          anchor = {id: row.dataset.messageId, offset: bounds.top - top};
          break;
        }
      }
    }
  }
  log.addEventListener('scroll', trackPosition, {passive: true});
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(trackPosition).observe(log);
  jump.onclick = () => {
    const focused = document.activeElement === jump;
    log.scrollTop = log.scrollHeight;
    trackPosition();
    if (focused) log.focus({preventScroll:true});
  };

  function reveal(row) {
    const target = row.querySelector('mark') || row;
    log.scrollTop += target.getBoundingClientRect().top - log.getBoundingClientRect().top - log.clientHeight * 0.32;
  }
  function showHit(index, scroll = true) {
    const total = hits.length;
    older.disabled = newer.disabled = total < 2;
    count.textContent = '';
    if (!total) return;
    hits[selected]?.removeAttribute('aria-current');
    selected = (index + total) % total;
    const current = hits[selected];
    current.setAttribute('aria-current','true');
    count.textContent = (selected + 1) + '/' + total;
    if (scroll) reveal(current);
  }
  function openContext(id) {
    // Restore the complete loaded transcript via its normal close handler.
    close.click();
    const row = Array.from(log.children).find(node => node.dataset.messageId === id);
    if (!row) return;
    row.classList.add('chat-context');
    row.tabIndex = -1;
    row.focus({preventScroll:true});
    reveal(row);
    trackPosition();
    setTimeout(() => row.classList.remove('chat-context'),2300);
  }
  function highlight(pattern, node) {
    const text = node.textContent, fragment = document.createDocumentFragment();
    let start = 0;
    for (const match of text.matchAll(pattern)) {
      const mark = document.createElement('mark');
      mark.textContent = match[0];
      fragment.append(text.slice(start,match.index),mark);
      start = match.index + match[0].length;
    }
    if (!start) return;
    fragment.append(text.slice(start));
    node.replaceChildren(fragment);
  }
  function markResults(query) {
    const same = query === lastQuery;
    const previous = same && hits[selected]?.dataset.messageId;
    hits = Array.from(log.querySelectorAll('.mm'));
    const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const pattern = new RegExp(escaped,'giu');
    for (const row of hits) {
      for (const node of row.querySelectorAll('.mm-body, :scope > b > span:not(.mava,.chat-message-actions), .chat-attachment b')) {
        highlight(pattern,node);
      }
      const context = document.createElement('button');
      context.type = 'button';
      context.className = 'chat-show-context';
      context.textContent = 'Показать в чате';
      context.onclick = () => openContext(row.dataset.messageId);
      row.append(context);
    }
    const index = previous ? hits.findIndex(row => row.dataset.messageId === previous) : -1;
    showHit(index < 0 ? hits.length - 1 : index, !same || index < 0);
  }
  input.addEventListener('keydown', event => {
    if (event.key !== 'Enter' || event.isComposing) return;
    event.preventDefault();
    if ((event.ctrlKey || event.metaKey) && hits.length) openContext(hits[selected].dataset.messageId);
    else showHit(selected + (event.shiftKey ? 1 : -1));
  });
  older.onclick = () => showHit(selected - 1);
  newer.onclick = () => showHit(selected + 1);
  for (const button of [older,newer]) {
    button.onmousedown = e => { if (document.activeElement === input) e.preventDefault(); };
  }
  toggle.addEventListener('click',() => toggle.setAttribute('aria-expanded',String(!bar.hidden)));
  close.addEventListener('click',() => toggle.setAttribute('aria-expanded','false'));
  window.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !bar.hidden && bar.contains(event.target) && !event.isComposing) {
      event.preventDefault();
      event.stopPropagation();
      close.click();
    }
  },true);

  function reset() {
    incoming = 0; newest = null; anchor = null;
    hits = []; lastQuery = ''; selected = 0;
    showHit(0);
    toggle.setAttribute('aria-expanded','false');
    jump.hidden = true;
  }
  function render(rows, following) {
    const query = input.value.trim();
    if (query) {
      markResults(query);
    } else {
      hits = [];
      showHit(0);
      if (!following && newest != null && !jump.hidden) {
        const previous = rows.findIndex(row => row.id === newest);
        if (previous !== -1) incoming += rows.length - 1 - previous;
      }
      newest = rows.at(-1)?.id;
      if (!following && anchor && log.clientHeight) {
        const row = Array.from(log.children).find(node => node.dataset.messageId === anchor.id);
        if (row) log.scrollTop += row.getBoundingClientRect().top - log.getBoundingClientRect().top - anchor.offset;
      }
    }
    lastQuery = query;
    trackPosition();
  }
  reset();
  window.chatTools = {render,reset};
})();
