// Local gift notes. The club server and other members never receive this data.
(function initWishlists() {
  const section = document.getElementById('wishlists');
  if (!section) return;
  const roster = typeof tenants !== 'undefined' && typeof names !== 'undefined'
    ? tenants.map((id, i) => [id, names[i]])
    : Array.from(document.querySelectorAll('.pc [data-char]'), el => [el.dataset.char, el.nextElementSibling.textContent]);
  const friends = new Map(roster.filter(([id, name]) => id && name).sort((a, b) => a[1].localeCompare(b[1], 'ru')));
  const gate = document.getElementById('gate');
  const icon = window.dfIcon?.('wishlists') || '';
  section.innerHTML = `
    <div class="wish-book">
      <div class="wish-toolbar">
        <label for="wishFriend">Чей список</label>
        <select id="wishFriend" disabled></select>
        <span id="wishCount"></span>
      </div>
      <form id="wishForm" autocomplete="off">
        <label id="wishLabel" for="wishText">Новое желание</label>
        <input id="wishText" type="text" placeholder="Что хочется получить в подарок?" maxlength="240" required>
        <button id="wishSave" type="submit" class="btn">Добавить</button>
        <button id="wishCancel" type="button" class="mini" hidden>Отмена</button>
      </form>
      <div class="wish-feedback">
        <span id="wishStatus" role="status"></span>
        <button type="button" class="mini" data-wish-action="undo" hidden>Вернуть</button>
      </div>
      <div class="wish-paper">
        <div id="wishEmpty">${icon}<strong>Пока нет желаний</strong><span>Запиши первую идею для подарка.</span></div>
        <ul id="wishList" aria-label="Желания"></ul>
      </div>
      <p id="wishStorage"></p>
    </div>`;

  const get = id => section.querySelector('#' + id);
  const chooser = get('wishFriend'), form = get('wishForm'), input = get('wishText');
  const list = get('wishList'), undo = section.querySelector('[data-wish-action="undo"]');
  for (const [id, name] of friends) chooser.add(new Option(name, id));

  let owner, storageKey, entries = [], editing = null, removed = null;
  const drafts = new Map();
  function account() {
    if (gate && !gate.hidden) return null;
    if (typeof SB !== 'undefined' && SB) return typeof myEmail === 'string' && myEmail.trim().toLowerCase() || null;
    return 'demo';
  }
  function localOnly() {
    storageKey = null;
    get('wishStorage').textContent = 'Хранилище браузера недоступно. Изменения останутся в этой вкладке до перезагрузки.';
  }
  function parseEntries(value) {
    const data = JSON.parse(value || '[]');
    if (!Array.isArray(data)) throw new TypeError('Invalid wishlist');
    return data.filter(item => item && friends.has(item.friend) && typeof item.id === 'string'
      && typeof item.text === 'string' && item.text.trim() && typeof item.done === 'boolean');
  }
  function stats() {
    const counts = Object.fromEntries([...friends.keys()].map(id => [id, 0]));
    let pending = 0, fulfilled = 0;
    if (owner && owner === account()) for (const item of entries) {
      if (item.done) fulfilled++;
      else { counts[item.friend]++; pending++; }
    }
    return {pending, fulfilled, counts};
  }
  window.dfWishStats = stats;
  function announce() { window.dispatchEvent(new CustomEvent('df:wishes', {detail: stats()})); }

  async function switchAccount() {
    const next = account();
    if (owner === next) return;
    owner = next;
    storageKey = null;
    entries = [];
    drafts.clear();
    chooser.disabled = true;
    chooser.selectedIndex = 0;
    clearEditor();
    render();
    announce();
    if (!next || !friends.size) return;
    try {
      // Separate local namespaces without persisting an e-mail in the key.
      const suffix = next === 'demo' ? 'demo' : Array.from(
        new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(next))),
        byte => byte.toString(16).padStart(2, '0')
      ).join('');
      if (owner !== next || account() !== next) return;
      storageKey = 'dearfriends.wishes.v1.' + suffix;
      entries = parseEntries(localStorage.getItem(storageKey));
      const last = localStorage.getItem(storageKey + '.friend');
      if (friends.has(last)) chooser.value = last;
      get('wishStorage').textContent = 'Списки хранятся только в этом браузере. Друзья их не видят.';
    } catch {
      if (owner !== next || account() !== next) return;
      localOnly();
    }
    chooser.disabled = false;
    render();
    announce();
  }

  function clearEditor() {
    editing = null;
    get('wishLabel').textContent = 'Новое желание';
    get('wishSave').textContent = 'Добавить';
    get('wishCancel').hidden = true;
    input.value = drafts.get(chooser.value) || '';
    input.setCustomValidity('');
  }
  function render(message = '') {
    const items = entries.filter(row => row.friend === chooser.value);
    const count = items.filter(row => row.done).length;
    get('wishCount').textContent = items.length ? 'Исполнено ' + count + ' из ' + items.length : '';
    get('wishEmpty').hidden = items.length > 0;
    get('wishStatus').textContent = message;
    undo.hidden = !removed;
    get('wishSave').disabled = input.disabled = chooser.disabled;
    list.replaceChildren();
    for (const item of items) {
      const li = document.createElement('li');
      li.innerHTML = `
        <label><input type="checkbox" data-wish-action="toggle"><span></span></label>
        <div class="wish-actions">
          <button type="button" class="mini" data-wish-action="edit">Изменить</button>
          <button type="button" class="mini" data-wish-action="delete">Удалить</button>
        </div>`;
      const box = li.querySelector('input');
      box.checked = item.done;
      box.setAttribute('aria-label', 'Исполнено — ' + item.text);
      li.querySelector('span').textContent = item.text;
      li.dataset.wishId = item.id;
      list.append(li);
    }
  }
  function save(message) {
    if (storageKey) {
      try { localStorage.setItem(storageKey, JSON.stringify(entries)); }
      catch { localOnly(); }
    }
    render(message);
    announce();
  }
  function addOrUpdate() {
    if (chooser.disabled || owner !== account()) return;
    const text = input.value.trim();
    input.setCustomValidity(text ? '' : 'Напиши, о чём мечтаешь.');
    if (!form.reportValidity()) return;
    const updating = editing !== null;
    if (updating) {
      const row = entries.find(item => item.id === editing && item.friend === chooser.value);
      if (!row) return;
      row.text = text;
    } else {
      const id = globalThis.crypto?.randomUUID?.() || Date.now().toString(36) + Math.random().toString(36).slice(2);
      entries.unshift({id, friend: chooser.value, text, done: false});
      drafts.delete(chooser.value);
    }
    removed = null;
    clearEditor();
    save(updating ? 'Желание изменено.' : 'Желание добавлено.');
    input.focus();
  }
  chooser.addEventListener('change', () => {
    if (owner !== account()) return;
    if (storageKey) {
      try { localStorage.setItem(storageKey + '.friend', chooser.value); }
      catch { localOnly(); }
    }
    removed = null;
    clearEditor();
    render();
  });
  input.addEventListener('input', () => {
    input.setCustomValidity('');
    if (!editing) drafts.set(chooser.value, input.value);
  });
  form.addEventListener('submit', event => { event.preventDefault(); addOrUpdate(); });
  // The offline viewer may sandbox native form submissions.
  get('wishSave').addEventListener('click', event => { event.preventDefault(); addOrUpdate(); });
  get('wishCancel').addEventListener('click', () => { clearEditor(); input.focus(); });
  list.addEventListener('click', event => {
    const control = event.target.closest('[data-wish-action]');
    if (!control || owner !== account()) return;
    const index = entries.findIndex(item => item.id === control.closest('li').dataset.wishId && item.friend === chooser.value);
    const row = entries[index];
    if (!row) return;
    removed = null;
    if (control.dataset.wishAction === 'edit') {
      editing = row.id;
      input.value = row.text;
      input.setCustomValidity('');
      get('wishLabel').textContent = 'Изменить желание';
      get('wishSave').textContent = 'Сохранить';
      get('wishCancel').hidden = false;
      get('wishStatus').textContent = '';
      undo.hidden = true;
      input.focus();
      input.select();
    } else if (control.dataset.wishAction === 'toggle') {
      const focusIndex = [...list.children].indexOf(control.closest('li'));
      row.done = control.checked;
      save(row.done ? 'Желание исполнилось!' : 'Желание снова в списке.');
      list.children[focusIndex].querySelector('input').focus({preventScroll: true});
    } else if (control.dataset.wishAction === 'delete') {
      if (editing === row.id) clearEditor();
      removed = {row, index};
      entries.splice(index, 1);
      save('Желание удалено.');
      undo.focus();
    }
  });
  undo.addEventListener('click', () => {
    if (!removed || owner !== account()) return;
    entries.splice(removed.index, 0, removed.row);
    removed = null;
    save('Желание восстановлено.');
    input.focus();
  });
  window.addEventListener('storage', event => {
    if (!storageKey || event.key !== storageKey || owner !== account()) return;
    try { entries = parseEntries(event.newValue); } catch { return; }
    if (editing && !entries.some(row => row.id === editing)) clearEditor();
    removed = null;
    render();
    announce();
  });
  const observer = new MutationObserver(switchAccount);
  if (gate) observer.observe(gate, {attributes: true, attributeFilter: ['hidden']});
  observer.observe(section, {attributes: true, attributeFilter: ['hidden']});
  switchAccount();
})();

// Private notes above stay local. Only explicit submissions here are shared.
window.clubWishes=(()=>{
 const section=document.getElementById('wishlists');
 const notes=document.createElement('details');
 notes.innerHTML='<summary>Личные заметки о подарках · на этом устройстве</summary>';
 notes.append(section.querySelector('.wish-book'));
 section.append(notes);
 const board=document.createElement('div');
 board.className='wish-book';
 board.innerHTML='<h3>Желания друзей</h3><div class="wish-toolbar"><label>Чей список <select></select></label><button class="mini" type="button">Обновить</button></div><form><input required maxlength="240" placeholder="Что тебе подарить?" aria-label="Новое желание"><button class="btn">Поделиться</button><button type="button" class="mini" hidden>Отмена</button></form><p role="status"></p><ul class="sharedList"></ul>';
 section.prepend(board);
 const find=q=>board.querySelector(q),select=find('select'),list=find('ul'),status=find('p'),form=find('form'),input=find('input'),cancel=find('form button[type=button]');
 let seq=0, items=[], editing=null, busy=false;
 function reset(){editing=null;input.value='';cancel.hidden=true;find('form button').textContent='Поделиться'}
 function render(){
   const mine=select.value===myEmail;
   form.hidden=!mine;
   list.replaceChildren();
   for(const row of items.filter(r=>r.owner===select.value)){
     const li=document.createElement('li'),text=document.createElement('span');
     text.textContent=(row.done?'✓ ':'')+row.body;
     if(row.done)text.style.textDecoration='line-through';
     li.append(text);list.append(li);
     if(!mine)continue;
     function button(label,action){
       const b=document.createElement('button');b.type='button';b.className='mini';b.textContent=label;b.onclick=action;li.append(b);
     }
     button(row.done?'Вернуть':'Исполнилось',()=>save(q=>q.update({done:!row.done}).eq('id',row.id)));
     button('Изменить',()=>{editing=row.id;input.value=row.body;cancel.hidden=false;find('form button').textContent='Сохранить';input.focus()});
     button('Удалить',()=>{if(confirm('Удалить это желание?'))save(q=>q.delete().eq('id',row.id))});
   }
   if(!list.children.length)list.textContent='В списке пока пусто.';
 }
 async function load(){
   if(!SB||!myEmail)return;
   const ticket=++seq;
   const result=await SB.from('club_wishes').select('*').order('created_at',{ascending:false});
   if(ticket!==seq)return;
   if(result.error){status.textContent='Не удалось обновить список. Повтори попытку.';return}
   items=result.data||[];status.textContent='Списки видны участникам клуба.';render();
 }
 async function save(change){
   if(busy||select.value!==myEmail)return;
   busy=true;board.inert=true;
   try{
     const result=await change(SB.from('club_wishes')).select('id').single();
     if(result.error)throw result.error;
     reset();await load();
   }catch{status.textContent='Не удалось сохранить. Обнови список и попробуй снова.'}
   finally{busy=false;board.inert=false}
 }
 function roster(){
   const last=select.value;
   select.replaceChildren(new Option('Мои желания',myEmail));
   for(const [email,m] of msgr.mem)if(email!==myEmail&&m.char)select.add(new Option(m.name||'Друг',email));
   if(last&&msgr.mem.has(last))select.value=last;
   render();load();
 }
 form.onsubmit=e=>{
   e.preventDefault();const body=input.value.trim();if(!body)return;
   save(q=>editing?q.update({body}).eq('id',editing):q.insert({body}));
 };
 select.onchange=()=>{reset();render()};cancel.onclick=reset;find('button').onclick=load;
 return {roster,load};
})();
