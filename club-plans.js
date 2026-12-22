// Club dates are calendar days in Moscow. Never convert an all-day event to local time.
window.clubPlans = (() => {
  const eventsList = $('#evList'), helpList = $('#hpList');
  const ev = $('#evForm'), hp = $('#hpForm');
  let upcoming = [], archive = [], requests = [], replies = new Map(), archiveSeq = 0;
  let eventView = 'next', helpView = 'all';
  const dateLabel = new Intl.DateTimeFormat('ru-RU', {
    day:'numeric', month:'long', year:'numeric', weekday:'short', timeZone:'UTC'
  });
  const dateOf = day => new Date(day + 'T00:00:00Z');
  const nextDay = day => new Date(+dateOf(day) + 86400000).toISOString().slice(0,10);
  const own = row => !!myEmail && String(row.by || '').toLowerCase() === myEmail;
  const displayName = email => memberName(msgr.mem.get(String(email || '').toLowerCase()));

  // iCalendar TEXT fields and physical lines (75 octets, including continuation space).
  function calendar(row) {
    const clean = value => String(value).replace(/[\u0000-\u001f\u007f]/g,' ').replace(/[\\;,]/g,'\\$&');
    const encoder = new TextEncoder();
    function fold(line) {
      let result = '', bytes = 0;
      for (const char of line) {
        const size = encoder.encode(char).length;
        if (bytes + size > 75) { result += '\r\n '; bytes = 1 }
        result += char;
        bytes += size;
      }
      return result;
    }
    const lines = [
      'BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Dear Friends//Club//RU','BEGIN:VEVENT',
      'UID:meeting-' + clean(row.id) + '@dearfriends.ru',
      'DTSTAMP:' + new Date().toISOString().replace(/[-:]/g,'').replace(/\.\d{3}Z$/,'Z'),
      'DTSTART;VALUE=DATE:' + row.date.replace(/-/g,''),
      'DTEND;VALUE=DATE:' + nextDay(row.date).replace(/-/g,''),
      'CLASS:PRIVATE','TRANSP:TRANSPARENT','SUMMARY:' + clean(row.title)
    ];
    if (row.place) lines.push('LOCATION:' + clean(row.place));
    lines.push('END:VEVENT','END:VCALENDAR','');
    return lines.map(fold).join('\r\n');
  }
  async function saveEvent(row) {
    const file = new File([calendar(row)], 'dear-friends-' + row.date + '.ics', {type:'text/calendar'});
    if (navigator.canShare?.({files:[file]}) && matchMedia('(pointer:coarse)').matches) {
      try { await navigator.share({files:[file]}); return }
      catch (err) { if (err.name === 'AbortError') return }
    }
    const link = document.createElement('a');
    link.href = URL.createObjectURL(file);
    link.download = file.name;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 60000);
  }

  function setup(form, label, list, items, onSelect) {
    const toolbar = document.createElement('div');
    toolbar.className = 'plans-switch';
    toolbar.setAttribute('role','group');
    toolbar.setAttribute('aria-label',label);
    for (const [value,name] of items) {
      const button = document.createElement('button');
      button.type = 'button';
      button.value = value;
      button.setAttribute('aria-controls',list.id);
      button.textContent = name;
      button.onclick = () => onSelect(value);
      toolbar.append(button);
    }
    const note = document.createElement('p');
    note.className = 'plans-note';
    note.setAttribute('role','status');
    form.after(note, toolbar);
    return {
      mark(value) {
        for (const button of toolbar.children) button.setAttribute('aria-pressed',String(button.value === value));
      },
      say(message,failed=false) { note.textContent=message;note.dataset.error=String(failed) }
    };
  }
  const meetings = setup(ev,'Когда встречаемся',eventsList,[['next','Ближайшие'],['past','Прошедшие']],selectEvents);
  const support = setup(hp,'Какие просьбы показать',helpList,[['all','Все'],['urgent','Срочно'],['own','Мои'],['joined','Помогаю']],value=>{
    helpView=value;
    renderHelpList();
  });
  meetings.mark(eventView);
  support.mark(helpView);

  function renderEventList() {
    const today=homeCalendar().today;
    const past=eventView==='past';
    const rows=past?archive:upcoming.filter(row=>row.date>=today);
    if (!rows.length) {
      eventsList.innerHTML='<div class="ev ui-empty">'+uiEmpty('calendar',past?'Прошедших встреч пока нет.':'Планов пока нет. Предложи встречу друзьям!')+'</div>';
      return;
    }
    eventsList.innerHTML=rows.map(row=>{
      const day=row.date===today?'Сегодня':row.date===nextDay(today)?'Завтра':'';
      const date=dateLabel.format(dateOf(row.date));
      const where=row.place?'<small>'+uiIcon('pin')+' '+esc(row.place)+'</small>':'';
      return '<article class="ev plan-card" data-plan-id="'+esc(row.id)+'">'+
        '<div class="d icon-action">'+uiIcon('calendar')+'<time datetime="'+esc(row.date)+'">'+(day?day+' · ':'')+esc(date)+'</time></div>'+
        '<h3>'+esc(row.title)+'</h3>'+where+
        '<footer><small>'+(own(row)?'Твоя встреча':esc(displayName(row.by)))+'</small><div class="plan-actions">'+
        (!past?'<button type="button" class="plan-save" data-calendar="'+esc(row.id)+'" title="Сохранить встречу на весь день (.ics)">'+uiAction('calendar','В календарь')+'</button>':'')+
        (own(row)?removeButton('ev',row.id,'Удалить встречу'):'')+
        '</div></footer></article>';
    }).join('');
  }
  async function selectEvents(view) {
    eventView=view;
    meetings.mark(view);
    const seq=++archiveSeq;
    if (view!=='past') {renderEventList();return}
    const client=SB, today=homeCalendar().today;
    eventsList.innerHTML='<div class="ev ui-empty">'+uiEmpty('pending','Загружаем прошедшие встречи…')+'</div>';
    try {
      const result=await client.from('events').select('id,title,date,place,by')
        .lt('date',today).order('date',{ascending:false}).order('id',{ascending:false}).limit(100);
      if (seq!==archiveSeq || client!==SB) return;
      archive=(checked(result)||[]).filter(row=>validDate(row)&&row.date<today);
      renderEventList();
    } catch {
      if (seq!==archiveSeq || client!==SB) return;
      eventsList.innerHTML='<div class="ev ui-empty">'+uiEmpty('alert','Не удалось загрузить прошедшие встречи.')+
        '<button type="button" class="mini" data-archive>Повторить</button></div>';
    }
  }
  function validDate(row) {
    return /^\d{4}-\d{2}-\d{2}$/.test(row.date) && Number.isFinite(+dateOf(row.date));
  }
  function removeButton(key,id,label) {
    return '<button class="plan-remove" data-'+key+'="'+esc(id)+'" type="button" title="'+label+'" aria-label="'+label+'">'+uiIcon('trash')+'</button>';
  }
  function renderHelpList() {
    support.mark(helpView);
    const rows=requests.filter(row=>helpView==='all' || (helpView==='urgent'&&row.urgent) ||
      (helpView==='own'&&own(row)) || (helpView==='joined'&&replies.get(row.id)?.has(myEmail)));
    if (!rows.length) {
      const empty={all:'Пока никто не просил о помощи.',urgent:'Срочных просьб нет.',own:'У тебя пока нет просьб.',joined:'Здесь появятся просьбы, на которые ты откликнешься.'};
      helpList.innerHTML='<div class="ev ui-empty">'+uiEmpty('heart',empty[helpView])+'</div>';
      return;
    }
    helpList.innerHTML=rows.map(row=>{
      const people=replies.get(row.id), joined=!!people?.has(myEmail);
      const count=people?.size||0;
      const names=own(row)&&count?' · '+esc([...people].map(displayName).join(', ')):'';
      const time=new Date(row.ts);
      return '<article class="ev plan-card'+(row.urgent?' urg':'')+'" data-plan-id="'+esc(row.id)+'">'+
        '<div class="d icon-action">'+uiIcon(row.urgent?'alert':'heart')+'<span>'+(row.urgent?'Срочно':'Просьба')+'</span></div>'+
        '<h3>'+esc(row.title)+'</h3>'+(row.text?'<small>'+esc(row.text)+'</small>':'')+
        '<footer><small>'+(own(row)?'Твоя просьба':esc(displayName(row.by)))+
        (Number.isFinite(+time)?' · '+esc(time.toLocaleDateString('ru-RU',{timeZone:'Europe/Moscow'})):'')+'</small>'+
        '<small>Откликов '+count+names+'</small><div class="plan-actions">'+
        (own(row)?removeButton('remove-help',row.id,'Удалить просьбу'):
          '<button class="hbtn icon-action'+(joined?' on':'')+'" type="button" data-hp="'+esc(row.id)+'">'+
          uiAction(joined?'check':'handshake',joined?'Отозвать отклик':'Могу помочь')+'</button>')+
        '</div></footer></article>';
    }).join('');
  }

  async function act(button,ui,operation,success,reload) {
    if (button.disabled || !SB || !myEmail) return;
    const client=SB;
    button.disabled=true;
    ui.say('Сохраняем…');
    try {
      const result=await operation(client);
      if (client!==SB) return;
      checked(result);
      ui.say(success);
      await reload();
    } catch {
      if (client===SB)ui.say('Не удалось сохранить изменения. Проверь подключение и повтори попытку.',true);
    } finally { button.disabled=false }
  }
  eventsList.onclick=e=>{
    const button=e.target.closest('button');
    if (!button)return;
    if (button.hasAttribute('data-archive'))return selectEvents('past');
    const row=(eventView==='past'?archive:upcoming).find(x=>String(x.id)===(button.dataset.ev||button.dataset.calendar));
    if (!row)return;
    if (button.dataset.calendar)return saveEvent(row).catch(()=>meetings.say('Не удалось сохранить файл календаря.',true));
    if (own(row)&&confirm('Удалить встречу «'+row.title+'» для всех?')) {
      act(button,meetings,c=>c.from('events').delete().eq('id',row.id).eq('by',myEmail),'Встреча удалена.',loadEvents);
    }
  };
  helpList.onclick=e=>{
    const button=e.target.closest('button');
    if (!button)return;
    const row=requests.find(x=>String(x.id)===(button.dataset.hp||button.dataset.removeHelp));
    if (!row)return;
    if (button.dataset.removeHelp && own(row)) {
      if (confirm('Удалить просьбу «'+row.title+'» и все отклики на неё?'))
        act(button,support,c=>c.from('help').delete().eq('id',row.id).eq('by',myEmail),'Просьба удалена.',loadHelp);
    } else if (button.dataset.hp && !own(row)) {
      const joined=replies.get(row.id)?.has(myEmail);
      act(button,support,c=>joined?c.from('help_resp').delete().eq('help_id',row.id).eq('email',myEmail):
        c.from('help_resp').insert({help_id:row.id,email:myEmail}),joined?'Отклик отозван.':'Ты откликнулся на просьбу.',loadHelp);
    }
  };
  for (const [id,label,limit] of [['evT','Название встречи',120],['evP','Место встречи',160],['evD','Дата встречи'],['hpT','Что нужно',120],['hpD','Подробности просьбы',500]]) {
    const input=$('#'+id);
    input.setAttribute('aria-label',label);
    if (limit)input.maxLength=limit;
    if (input.required && limit)input.pattern='.*\\S.*';
  }
  $('#hpT').placeholder='Что нужно';
  $('#evD').min=homeCalendar().today;
  $('#evD').onfocus=()=>$('#evD').min=homeCalendar().today;
  ev.onsubmit=e=>{
    e.preventDefault();
    $('#evD').min=homeCalendar().today;
    if(!ev.reportValidity())return;
    const row={title:$('#evT').value.trim(),date:$('#evD').value,place:$('#evP').value.trim(),by:myEmail};
    act(ev.querySelector('button'),meetings,c=>c.from('events').insert(row),'Встреча добавлена.',()=>{
      ev.reset();selectEvents('next');return loadEvents();
    });
  };
  hp.onsubmit=e=>{
    e.preventDefault();
    if(!hp.reportValidity())return;
    const row={title:$('#hpT').value.trim(),text:$('#hpD').value.trim(),urgent:$('#hpU').checked,by:myEmail};
    act(hp.querySelector('button'),support,c=>c.from('help').insert(row),'Просьба добавлена.',()=>{
      hp.reset();helpView='all';return loadHelp();
    });
  };
  return {
    events(rows) {
      upcoming=rows.filter(validDate).sort((a,b)=>a.date.localeCompare(b.date));
      selectEvents(eventView);
    },
    help(rows,responses) {
      requests=rows.slice().sort((a,b)=>Number(!!b.urgent)-Number(!!a.urgent)||new Date(b.ts)-new Date(a.ts));
      replies=new Map();
      for(const row of responses) {
        if(!replies.has(row.help_id))replies.set(row.help_id,new Set());
        replies.get(row.help_id).add(String(row.email).toLowerCase());
      }
      renderHelpList();
    },
    async locate(scope,id) {
      if(scope==='help'){helpView='all';renderHelpList()}
      if(scope==='events')await selectEvents(upcoming.some(row=>row.id===id)?'next':'past');
    },
    roster() {
      if(eventsList.querySelector('.plan-card'))renderEventList();
      if(helpList.querySelector('.plan-card'))renderHelpList();
    }
  };
})();
