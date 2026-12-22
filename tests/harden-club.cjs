// Isolated PostgreSQL fixtures. The net stub cannot contact external services.
const {PGlite} = require('@electric-sql/pglite');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const read = file => fs.readFileSync(path.resolve(__dirname, '../supabase', file), 'utf8');

(async () => {
  const db = new PGlite();
  try {
    await db.exec(`
      create role authenticated;
      create role anon;
      create role service_role;
      create schema auth;
      create table auth.users(id uuid primary key, email text);
      create function auth.jwt() returns jsonb language sql stable as $$
        select jsonb_build_object('email',current_setting('test.email',true)) $$;
      create function auth.uid() returns uuid language sql stable as $$
        select nullif(current_setting('test.uid',true),'')::uuid $$;
      create schema storage;
      create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
      create table storage.objects(id uuid primary key default gen_random_uuid(),bucket_id text,name text,owner_id text,metadata jsonb,unique(bucket_id,name));
      create function storage.foldername(text) returns text[] language sql immutable as $$
        select (string_to_array($1,'/'))[:cardinality(string_to_array($1,'/'))-1] $$;
      grant usage on schema auth,storage to authenticated;
      alter table storage.objects enable row level security;
      grant select,insert,delete on storage.objects to authenticated;
      create schema net;
      create function net.http_post(url text,body jsonb,timeout_milliseconds integer)
        returns bigint language sql as $$ select 1::bigint $$;
      create publication supabase_realtime;
      alter default privileges in schema public grant all on tables to authenticated,anon;
      alter default privileges in schema public grant usage on sequences to authenticated;
    `);
    const schema = read('schema.sql').split('-- 20. Права участников')[0]
      .replace('create extension if not exists pg_net with schema extensions;', '');
    const hardening = read('harden-club.sql') + '\n-- 21. Ответы' + read('schema.sql').split('-- 21. Ответы')[1];
    await db.exec(schema);
    await db.exec(hardening);
    await db.exec(schema);
    await db.exec(hardening);
    const query = async (sql,args=[]) => (await db.query(sql,args)).rows;
    const one = async (sql,args=[]) => Object.values((await query(sql,args))[0])[0];
    const denied = sql => assert.rejects(query(sql), {code:'42501'});
    const who = async n => query(`select set_config('test.email',email,false),
        set_config('test.uid',id::text,false) from auth.users where email=$1`,[n+'@test.invalid']);
    await db.exec(`
      insert into auth.users select gen_random_uuid(),n||'@test.invalid' from unnest(array['a','b','c','out']) n;
      insert into public.members(email,name) values('a@test.invalid','А'),('b@test.invalid','Б'),('c@test.invalid','В');
      set role anon;`);
    await denied('select is_member()');
    await denied('select * from events');
    await denied('select * from members');
    await db.exec('reset role');
    assert.equal(await one("select public=false and file_size_limit=26214400 and 'image/png'=any(allowed_mime_types) and not 'image/svg+xml'=any(allowed_mime_types) from storage.buckets where id='photos'"),true);
    await who('a');
    await db.exec('set role authenticated');
    await query("update members set nickname='Алиса',birthday='1998-02-01' where email='a@test.invalid'");
    await denied("update members set name='Не меняется'");
    await denied("delete from conversation_members");
    await denied("delete from conversations");
    await denied("select secret from push_keys");
    await denied("select auth_key from push_devices");
    await query(`insert into push_devices(endpoint,p256dh,auth_key)
      values ('https://web.push.apple.com/test-device',repeat('x',87),repeat('x',22))`);
    assert.equal((await query("select endpoint from push_devices")).length,1);
    await query('select test_my_push()');
    await query("insert into events(title,date,place,by) values('Встреча',current_date,'Парк','a@test.invalid')");
    await denied("insert into events(title,date,by) values('Встреча',current_date,'b@test.invalid')");
    await denied("insert into events(title,date,by) values(repeat('а',121),current_date,'a@test.invalid')");
    const request = await one("insert into help(title,text,urgent,by) values('Подвезти','Домой',false,'a@test.invalid') returning id");
    await denied("insert into help(title,by) values('Чужая просьба','c@test.invalid')");
    await denied("insert into help(title,text,by) values('Просьба',repeat('а',501),'a@test.invalid')");
    const dm = await one("select create_conversation('dm',null,array['b@test.invalid'])");
    assert.equal(await one("insert into chat(name,text) values('Другое имя','Привет') returning name"),'Алиса');
    await denied("insert into chat(name,text) values('Алиса',repeat('а',501))");
    await denied("insert into chat(name,text) values('Алиса','    ')");
    const [post] = await query(`insert into messages(conversation_id,author_email,author_name,text)
      values($1,'a@test.invalid','Другое имя','Привет') returning id,author_name`,[dm]);
    assert.equal(post.author_name,'Алиса');
    const photo = 'receipts/fixture.png';
    await query(`insert into storage.objects(bucket_id,name,owner_id,metadata)
      values('photos',$1,auth.uid()::text,'{"size":2000}'),('photos','gallery.jpg',auth.uid()::text,'{"size":2000}')`,[photo]);
    await denied("insert into receipts(amount,by,path) values(21,'a@test.invalid','gallery.jpg')");
    const switchUser = async n => {await db.exec('reset role');await who(n);await db.exec('set role authenticated')};
    await switchUser('b');
    assert.equal((await query("select endpoint from push_devices")).length,0);
    assert.equal((await query("delete from events returning id")).length,0);
    assert.equal((await query("delete from help returning id")).length,0);
    await query("insert into help_resp(email,help_id) values('b@test.invalid',$1)",[request]);
    await query("insert into message_reactions(message_id,email,emoji) values($1,'b@test.invalid','👍')",[post.id]);
    await denied("insert into message_reactions(message_id,email,emoji) values("+post.id+",'b@test.invalid','не реакция')");
    assert.equal((await query("select name from storage.objects")).length,0);
    await switchUser('a');
    await query("insert into receipts(amount,by,path) values(23,'a@test.invalid',$1)",[photo]);
    await query("insert into photos(path,by) values('gallery.jpg','a@test.invalid')");
    await switchUser('b');
    assert.equal((await query("select name from storage.objects")).length,2);
    await denied("insert into receipts(amount,by,path) values(23,'b@test.invalid','receipts/fixture.png')");
    await switchUser('c');
    assert.equal((await query("select * from messages")).length,0);
    assert.equal((await query("select * from message_reactions")).length,0);
    await denied("insert into message_reactions(message_id,email,emoji) values("+post.id+",'c@test.invalid','👍')");
    await denied('select * from public.push_jobs');
    assert.equal((await query("select * from club_inbox where scope=$1",[dm])).length,0);
    await denied("insert into message_marks(scope,target,kind) values('"+dm+"',"+post.id+",'pin')");
    await switchUser('b');
    assert.equal(await one("select seen from club_inbox where scope=$1 and kind='message'",[dm]),false);
    await query("insert into message_marks(scope,target,kind) values($1,$2,'seen'),($1,$2,'pin')",[dm,post.id]);
    await query("insert into message_marks(scope,target,kind) values($1,$2,'seen') on conflict(scope,target,kind,actor) do nothing",[dm,post.id]);
    assert.equal(await one("select seen from club_inbox where scope=$1 and kind='message'",[dm]),true);
    await query("update club_inbox set seen=true where seen=false");
    assert.equal((await query("select * from club_inbox where not seen")).length,0);
    await query("insert into messages(conversation_id,author_email,author_name,text,reply_id) values($1,'b@test.invalid','Б','Ответ',$2)",[dm,post.id]);
    await query("insert into chat(name,text,reply_id) values('Б','Ответ',1)");
    await switchUser('a');
    for(const k of ['pin','reply','reaction','response'])assert.equal(await one("select exists(select from club_inbox where kind=$1)",[k]),true,k);
    assert.equal((await query("select * from message_marks")).length,2);
    assert.equal((await query("delete from message_marks returning id")).length,0);
    await denied("update club_inbox set actor='b@test.invalid'");
    await denied("insert into club_inbox(actor,recipient,kind,scope,target) values('a','b','pin','all',1)");
    await denied("insert into message_marks(scope,target,kind) values('"+dm+"',"+post.id+",'seen')");
    const other=await one("select create_conversation('dm',null,array['c@test.invalid'])");
    await denied("insert into messages(conversation_id,author_email,author_name,text,reply_id) values('"+other+"','a@test.invalid','А','Нет',"+post.id+")");
    await switchUser('c');
    assert.equal((await query("select * from message_marks")).length,0);
    await switchUser('b');
    assert.equal((await query("delete from message_marks returning id")).length,1);
    await switchUser('a');
    await query("delete from messages where id=$1",[post.id]);
    assert.equal(await one("select reply_id from messages where conversation_id=$1",[dm]),null);
    assert.equal((await query("select * from message_marks")).length,0);
    await switchUser('b');
    assert.equal((await query("select * from club_inbox where scope=$1 and target=$2",[dm,post.id])).length,0);
    console.log("PASS isolated inbox, scoped replies, reads, pin permissions, deletion cleanup");
    await switchUser('out');
    assert.equal((await query("select * from chat")).length,0);
    assert.equal((await query("select name from storage.objects")).length,0);
    await denied("insert into help(title,by) values('Тест','out@test.invalid')");
    console.log('PASS schema + hardening x2, roles, profiles, authors, direct messages, reactions, photos, receipts and device privacy');
  } finally {await db.close()}
})().catch(err=>{console.error(err.message,err.detail,err.where);process.exitCode=1});
