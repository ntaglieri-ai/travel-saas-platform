// Run with @electric-sql/pglite 0.5.16 installed in a disposable test directory.
import { PGlite } from '@electric-sql/pglite'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'

const db = new PGlite()
const [a,b,u,v,op,root,t,w] = Array.from({length:8}, () => crypto.randomUUID())
const value = async sql => Object.values((await db.query(sql)).rows[0])[0]
const login = id => db.exec(`reset role; set role authenticated; set request.uid = '${id}'`)
await db.exec(`
create role anon;
create role authenticated;
create schema auth;
grant usage on schema auth to authenticated;
create table auth.users(id uuid primary key);
create function auth.uid() returns uuid language sql as $$select current_setting('request.uid')::uuid$$;
create table agencies(id uuid primary key,name text,logo_url text,primary_color text,accent_color text,emergency_phone text);
create table agency_members(agency_id uuid,user_id uuid,role text);
create table trips(id uuid primary key default gen_random_uuid(),agency_id uuid,slug text,pin_code text,
  access_token text default replace(gen_random_uuid()::text,'-',''),client_name text,destination text,tagline text,cover_url text,data jsonb);
create policy legacy_open on trips using (true);
create policy legacy_brand on agencies using (true);
insert into auth.users values ('${u}'),('${v}'),('${op}'),('${root}');
insert into agencies(id,name) values ('${a}','Alba'),('${b}','Bora');
insert into agency_members values ('${a}','${u}','admin'),('${b}','${v}','admin'),('${a}','${op}','operator');
insert into trips(id,agency_id,slug) values ('${t}','${a}','alba'),('${w}','${b}','bora');
`)
await db.exec(readFileSync('supabase/migrations/20261220000100_agency_isolation.sql','utf8'))
await db.exec(`insert into vd_private.platform_admins values ('${root}')`)
for (const [user,own,other,trip,foreign] of [[u,a,b,t,w],[v,b,a,w,t]]) {
  await login(user)
  assert.equal(await value('select agency_id from vd_my_agencies()'),own)
  assert.equal(await value('select count(*) from agencies'),1)
  assert.equal(await value('select count(*) from agency_members'),1)
  assert.equal(await value('select count(*) from trips'),1)
  assert.equal(await value('select id from trips'),trip)
  assert.equal((await db.query(`update agencies set name='X' where id='${other}'`)).affectedRows,0)
  assert.equal((await db.query(`update agencies set name=name where id='${own}'`)).affectedRows,1)
  assert.equal((await db.query(`delete from trips where id='${foreign}'`)).affectedRows,0)
  await assert.rejects(db.exec(`insert into trips(agency_id) values ('${other}')`),{code:'42501'})
  await assert.rejects(db.exec(`insert into vd_documents(agency_id,trip_id,filename,content) values ('${own}','${foreign}','x','x')`),{code:'23503'})
  await db.exec(`insert into vd_documents(agency_id,trip_id,filename,content) values ('${own}','${trip}','x','x')`)
  assert.equal(await value('select count(*) from vd_documents'),1)
  assert.equal(await value(`select vd_rotate('${other}','${foreign}')`),false)
  const token = await value('select access_token from trips')
  assert.equal(await value(`select vd_brand('${token}')->>'id'`),own)
  assert.equal(await value(`select vd_rotate('${own}','${trip}')`),true)
  assert.equal(await value(`select vd_brand('${token}')`),null)
  assert.notEqual(await value('select access_token from trips'),token)
}
await login(op)
assert.equal(await value(`select vd_rotate('${a}','${t}')`),false)
assert.equal((await db.query("update agencies set name='X'")).affectedRows,0)
assert.equal((await db.query('delete from trips')).affectedRows,0)
await assert.rejects(db.exec("update agency_members set role='admin'"),{code:'42501'})
await db.exec(`insert into trips(agency_id) values ('${a}')`)
await login(root)
assert.equal(await value('select count(*) from vd_my_agencies()'),2)
await db.exec(`reset role; delete from agency_members where user_id='${u}'`)
await login(u)
assert.equal(await value('select count(*) from trips'),0)
await db.exec('reset role; set role anon')
assert.equal(await value('select vd_brand(null)'),null)
for (const table of ['trips','agencies','agency_members','vd_documents']) {
  await assert.rejects(db.exec('select * from '+table),{code:'42501'})
}
await db.close()
console.log('PASS: Alba / Bora, membership, brand, trips, documents, roles, rotation and revocation')
