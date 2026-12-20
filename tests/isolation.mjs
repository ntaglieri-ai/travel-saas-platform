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
`)
await db.exec(readFileSync('tests/legacy.sql','utf8'))
await db.exec(`
create policy legacy_open on trips using (true);
create policy legacy_brand on agencies using (true);
insert into auth.users values ('${u}'),('${v}'),('${op}'),('${root}');
insert into agencies(id,name,slug) values ('${a}','Alba','alba'),('${b}','Bora','bora');
insert into agency_members values ('${a}','${u}','owner'),('${b}','${v}','owner'),('${a}','${op}','editor');
insert into trips(id,agency_id,slug,pin_code,client_name,destination) values ('${t}','${a}','alba','1234','A','Roma'),('${w}','${b}','bora','5678','B','Parigi');
`)
await db.exec(readFileSync('supabase/migrations/20261220000100_agency_isolation.sql','utf8'))
await db.exec(`insert into vd_private.platform_admins values ('${root}')`)
await db.exec('set role anon')
const payload = JSON.stringify({version:2,trip:{},items:[],checklist:{}})
const old = await value("select open_trip_by_code('alba','1234')->>'token'")
assert.match(old,/^[0-9a-f]{32}$/)
assert.equal(await value(`select save_trip_by_token('${old}','${payload}')`),true)
assert.equal(await value(`select get_trip_bundle_by_token('${old}')->>'destination'`),'Roma')
for (let i=1;i<=5;i++) assert.equal(await value("select open_trip_by_code('bora','0000')->>'status'"),i===5?'locked':'invalid')
assert.equal(await value("select open_trip_by_code('bora','5678')->>'status'"),'locked')
for (const [user,own,other,trip,foreign] of [[u,a,b,t,w],[v,b,a,w,t]]) {
  await login(user)
  assert.equal(await value('select role from vd_my_agencies()'),'agency_admin')
  assert.equal((await db.query(`update trips set destination='X' where id='${foreign}'`)).affectedRows,0)
  await assert.rejects(db.exec(`update trips set agency_id='${other}'`),{code:'42501'})
  assert.equal(await value('select agency_id from vd_my_agencies()'),own)
  assert.equal(await value('select count(*) from agencies'),1)
  assert.equal(await value('select count(*) from agency_members'),1)
  assert.equal(await value('select count(*) from trips'),1)
  assert.equal(await value('select id from trips'),trip)
  assert.equal((await db.query(`update agencies set name='X' where id='${other}'`)).affectedRows,0)
  assert.equal((await db.query(`update agencies set name=name where id='${own}'`)).affectedRows,1)
  assert.equal((await db.query(`delete from trips where id='${foreign}'`)).affectedRows,0)
  await assert.rejects(db.exec(`insert into trips(agency_id,slug,pin_code,client_name,destination) values ('${other}','wrong','1234','A','Roma')`),{code:'42501'})
  await assert.rejects(db.exec(`insert into vd_documents(agency_id,trip_id,filename,content) values ('${own}','${foreign}','x','x')`),{code:'23503'})
  await db.exec(`insert into vd_documents(agency_id,trip_id,filename,content) values ('${own}','${trip}','x','x')`)
  assert.equal(await value('select count(*) from vd_documents'),1)
  assert.equal(await value(`select vd_rotate('${other}','${foreign}')`),false)
  const token = await value('select access_token from trips')
  assert.equal(await value(`select vd_brand('${token}')->>'id'`),own)
  assert.equal(await value(`select vd_rotate('${own}','${trip}')`),true)
  assert.equal(await value(`select vd_brand('${token}')`),null)
  assert.equal(await value(`select get_trip_bundle_by_token('${token}')`),null)
  assert.equal(await value(`select save_trip_by_token('${token}','${payload}')`),false)
  assert.notEqual(await value('select access_token from trips'),token)
}
assert.equal(await value("select open_trip_by_code('alba','1234')->>'status'"),'invalid')
assert.deepEqual(await value('select data from trips'),{})
await login(op)
assert.equal(await value('select role from vd_my_agencies()'),'operator')
assert.equal(await value(`select vd_rotate('${a}','${t}')`),false)
assert.equal((await db.query("update agencies set name='X'")).affectedRows,0)
assert.equal((await db.query('delete from trips')).affectedRows,0)
await assert.rejects(db.exec("update agency_members set role='admin'"),{code:'42501'})
await db.exec(`insert into trips(agency_id,slug,pin_code,client_name,destination) values ('${a}','new','1234','A','Roma')`)
await login(root)
assert.equal(await value('select role from vd_my_agencies() limit 1'),'platform_admin')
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
