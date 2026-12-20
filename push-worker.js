const notices = {
  test:['Уведомления включены','Проверка связи с домом прошла успешно.',''],
  chat:['Общий чат','В доме новое сообщение.','chat'],
  messages:['Сообщения','Тебе написали в беседе.','chat'],
  events:['Новая встреча','Загляни в события дома.','events'],
  help:['Нужна помощь','Кто-то из друзей просит помочь.','help']
};
self.addEventListener('push', event => {
  let kind;
  try {kind=event.data.json().kind} catch {}
  const [title, body, section] = Object.hasOwn(notices,kind) ? notices[kind] : ['Dear Friends','В доме новости.',''];
  event.waitUntil(self.registration.showNotification(title,{
    body,icon:'/assets/home-192.png',tag:'house-'+section,data:{section}
  }));
});
self.addEventListener('notificationclick', event => {
  event.notification.close();
  event.waitUntil((async()=>{
    const section=event.notification.data?.section;
    const hash=['chat','events','help'].includes(section)?'#'+section:'';
    const windows=await clients.matchAll({type:'window',includeUncontrolled:true});
    const app=windows.find(c=>new URL(c.url).pathname==='/');
    if(!app)return clients.openWindow('/'+hash);
    await app.focus();
    if(hash)app.postMessage({openRoom:section});
  })());
});
