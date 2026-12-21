// Run with @electric-sql/pglite 0.5.16 installed in a disposable test directory.
import { PGlite } from '@electric-sql/pglite'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'

const db = new PGlite()
const [a, b, u, v, op, root, t, w] = Array.from({ length: 8 }, () => crypto.randomUUID())
const value = async (sql) => Object.values((await db.query(sql)).rows[0])[0]
const login = (id) => db.exec(`reset role; set role authenticated; set request.uid = '${id}'`)
await db.exec(`
create role anon;
create role authenticated;
create schema auth;
grant usage on schema auth to authenticated;
create table auth.users(id uuid primary key);
create function auth.uid() returns uuid language sql as $$select current_setting('request.uid')::uuid$$;
`)
await db.exec(readFileSync('tests/legacy.sql', 'utf8'))
await db.exec(`
create policy legacy_open on trips using (true);
create policy legacy_brand on agencies using (true);
insert into auth.users values ('${u}'),('${v}'),('${op}'),('${root}');
insert into agencies(id,name,slug) values ('${a}','Alba','alba'),('${b}','Bora','bora');
insert into agency_members values ('${a}','${u}','owner'),('${b}','${v}','owner'),('${a}','${op}','editor');
insert into trips(id,agency_id,slug,pin_code,client_name,destination) values ('${t}','${a}','alba','1234','A','Roma'),('${w}','${b}','bora','5678','B','Parigi');
`)
await db.exec(readFileSync('supabase/migrations/20261220000100_agency_isolation.sql', 'utf8'))
await db.exec(readFileSync('supabase/migrations/20261221000100_agency_workspace.sql', 'utf8'))
await db.exec(readFileSync('supabase/migrations/20261221000300_desk.sql', 'utf8'))
await db.exec(readFileSync('supabase/migrations/20261221000200_platform.sql', 'utf8'))
await db.exec(readFileSync('supabase/migrations/20261221000400_identity.sql', 'utf8'))
await login(u)
const contact = await value(
  `insert into vd_clients(agency_id,name,phone) values ('${a}','Rossi','123') returning id`,
)
const offer = await value(
  `insert into vd_offers(agency_id,title,destination,description,price,departure,expires,status) values ('${a}','Tour','Roma','Centro',99,'2027-01-03','2027-01-02','Pubblicata') returning id`,
)
await db.exec(`insert into vd_requests(agency_id,client_id,offer_id,trip_id,subject,people,status) values ('${a}','${contact}','${offer}','${t}','Roma',2,'Confermata');
insert into vd_stops(agency_id,trip_id,day,at_time,kind,title) values ('${a}','${t}','2027-01-03','11:30','Hotel','Centro')`)
const doc = await value(
  `insert into vd_documents(agency_id,trip_id,filename,content) values ('${a}','${t}','v.pdf',decode('25504446','hex')) returning id`,
)
const token = await value('select access_token from trips')
const desk = () => value(`select vd_travel_desk('${token}')`)
await db.exec(`update agencies set desk_profile='{"slogan":"Ciao"}',desk_portals='{"b2b":"private"}';
update vd_offers set expires=current_date+4, departure=current_date+5`)
assert.equal((await desk()).offers.length, 0)
await assert.rejects(db.exec(`insert into vd_shares values ('${a}','${offer}','${w}')`), { code: '23503' })
await db.exec(`insert into vd_shares values ('${a}','${offer}','${t}')`)
assert.equal((await desk()).offers.length, 1)
await db.exec('update vd_offers set expires=current_date-1')
assert.equal((await desk()).offers.length, 0)
await db.exec('update vd_offers set expires=current_date+4,seats=0')
assert.equal((await desk()).offers.length, 0)
await db.exec('update vd_offers set seats=2')
await login(op)
await db.exec("update agencies set desk_profile='{}'")
assert.equal((await desk()).profile.slogan, 'Ciao')
await login(v)
assert.equal(await value('select count(*) from vd_shares'), 0)
assert.equal(await value(`select count(*) from agencies where id='${a}'`), 0)
const foreignToken = await value('select access_token from trips')
for (const table of ['vd_clients', 'vd_requests', 'vd_offers', 'vd_stops', 'vd_documents']) {
  assert.equal(await value('select count(*) from ' + table), 0)
}
await assert.rejects(
  db.exec(
    `insert into vd_requests(agency_id,client_id,people,subject,status) values ('${b}','${contact}',2,'Roma','Richiesta')`,
  ),
  { code: '23503' },
)
await db.exec('reset role;set role anon')
assert.deepEqual(Object.keys(await value(`select vd_identity('${a}')`)).sort(), [
  'accent_color',
  'logo_url',
  'name',
  'primary_color',
])
assert.equal(await value(`select vd_identity('${root}')`), null)
assert.equal((await desk()).offers.length, 1)
assert.ok(!JSON.stringify(await desk()).includes('private'))
assert.equal((await value(`select vd_travel_desk('${foreignToken}')`)).offers.length, 0)
const read = () => value(`select vd_program('${token}')`)
const file = (key) => value(`select vd_pdf('${key}','${doc}')`)
assert.equal((await read()).stops[0].title, 'Centro')
assert.equal((await read()).documents[0].id, doc)
assert.equal(await file(token), 'JVBERg==')
assert.equal(await file(foreignToken), null)
await db.exec(`select save_trip_by_token('${token}','{"version":2,"items":[],"trip":{},"checklist":{}}')`)
assert.equal((await read()).stops[0].title, 'Centro')
await login(u)
await db.exec(`select vd_rotate('${a}','${t}')`)
assert.equal(await desk(), null)
assert.equal(await read(), null)
assert.equal(await file(token), null)
await db.exec(`delete from trips where id='${t}'`)
assert.equal(await value('select count(*) from vd_stops'), 0)
assert.equal(await value('select trip_id from vd_requests'), null)
const request = await value('select id from vd_requests')
const create = () => value(`select vd_create_portal('${a}','${request}','Roma','4321')`)
const newPortal = await create()
assert.equal(await create(), newPortal)
assert.equal(await value('select count(*) from trips'), 1)
assert.equal(await value('select client_name from trips'), 'Rossi')
await login(v)
await assert.rejects(create(), { code: 'P0002' })
await db.close()
console.log('PASS: offers, requests, isolation, programme, PDF access, rotation and trip deletion')
