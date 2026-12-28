import { PGlite } from '@electric-sql/pglite'
import { readFileSync, readdirSync } from 'node:fs'
import assert from 'node:assert/strict'
const db = new PGlite()
const value = async (sql) => Object.values((await db.query(sql)).rows[0])[0]
const login = (id) => db.exec("reset role; set role authenticated; set request.uid = '" + id + "'")
await db.exec(`create role anon; create role authenticated; create schema auth;
grant usage on schema auth to authenticated;
create table auth.users(id uuid primary key);
create function auth.uid() returns uuid language sql as $$select current_setting('request.uid')::uuid$$;`)
await db.exec(readFileSync('tests/legacy.sql', 'utf8'))
for (const f of readdirSync('supabase/migrations')
  .filter((x) => x.endsWith('.sql'))
  .sort())
  await db.exec(readFileSync('supabase/migrations/' + f, 'utf8'))
const [a, b] = ['Alba', 'Bora'].map((name) => ({
  name,
  id: crypto.randomUUID(),
  user: crypto.randomUUID(),
  r: crypto.randomUUID(),
}))
for (const x of [a, b]) {
  await db.exec(`reset role; insert into auth.users values ('${x.user}');
 insert into agencies(id,name,slug) values ('${x.id}','${x.name}','${x.name}');
 insert into agency_members(agency_id,user_id,role) values ('${x.id}','${x.user}','editor');
 insert into vd_clients(id,agency_id,name,phone) values ('${x.id}','${x.id}','Privato','123');
 insert into vd_requests(id,agency_id,client_id,subject,people,amount,status,notes)
 values ('${x.r}','${x.id}','${x.id}','Roma',2,990,'Preventivo','Segreto')`)
}
const publish = (
  x,
  request = x.r,
  body = `jsonb_build_object('expires',current_date+3,'title','Roma','program','Visita','amount',990,'people',2,'notes','Segreto','confirmation',true)`,
) => value(`select vd_publish_proposal('${x.id}','${request}',${body})`)
const read = (t) => value(`select vd_read_proposal('${t}')`)
await login(a.user)
const old = await publish(a),
  token = await publish(a)
assert.equal(await read(old), null)
await login(b.user)
const other = await publish(b)
assert.equal(await value('select count(*) from vd_proposals'), 1)
assert.equal(await value('select token from vd_proposals'), other)
await assert.rejects(publish(a))
await assert.rejects(publish(b, a.r))
await assert.rejects(publish(a, a.r, 'null'))
await db.exec('reset role; set role anon')
await assert.rejects(value('select * from vd_proposals'))
await assert.rejects(publish(a))
const visible = await read(token)
assert.equal(visible.brand.name, 'Alba')
assert.doesNotMatch(JSON.stringify(visible), /Segreto|Privato|123|Bora/)
assert.equal(await read(crypto.randomUUID()), null)
await login(a.user)
await publish(a, a.r, 'null')
assert.equal(await read(token), null)
const fresh = await publish(a)
await db.exec("update vd_requests set status='Confermata';update vd_requests set status='Preventivo'")
assert.equal(await read(fresh), null)
await db.exec('reset role; update vd_proposals set expires=current_date-2')
assert.equal(await read(other), null)
const reply = (t, decision, msg = '') =>
  value(`select vd_reply_proposal('${t}','${decision}','${msg}')`)
const confirm = (t, dest = 'Roma') =>
  value(`select vd_confirm_proposal('${a.id}','${a.r}','${t}','${dest}','0123')`)
await login(a.user)
const plain = await publish(a, a.r, `jsonb_build_object('expires',current_date+3,'title','Roma','program','Visita','amount',990,'people',2)`)
await db.exec('reset role; set role anon')
assert.equal((await read(plain)).confirmation, false)
assert.equal(await reply(plain, 'accepted'), false)
assert.equal(await reply(plain, 'changes', 'Volo serale'), false)
await login(a.user)
const revision = await publish(a)
assert.equal((await read(revision)).confirmation, true)
await db.exec('reset role; set role anon')
await assert.rejects(value('select * from vd_proposal_replies'))
await assert.rejects(value('select * from vd_pending_replies'))
await assert.rejects(confirm(revision))
assert.equal(await reply(other, 'accepted'), false)
assert.equal(await reply(old, 'accepted'), false)
assert.equal(await reply(revision, 'changes', '   '), false)
assert.equal(await reply(revision, 'changes', 'X'.repeat(1201)), false)
assert.equal(await reply(revision, 'invalid'), false)
assert.equal(await reply(revision, 'changes', 'Volo serale'), true)
assert.equal(await reply(revision, 'accepted'), false)
assert.equal((await read(revision)).reply, 'changes')
assert.doesNotMatch(JSON.stringify(await read(revision)), /Volo serale/)
await login(b.user)
assert.equal(await value('select count(*) from vd_proposal_replies'), 0)
await login(a.user)
assert.equal(await value('select message from vd_pending_replies'), 'Volo serale')
await assert.rejects(confirm(revision))
const obsolete = await publish(a)
assert.equal(await value('select count(*) from vd_pending_replies'), 0)
assert.equal(await reply(obsolete,'accepted'), true)
const final = await publish(a)
await assert.rejects(confirm(obsolete))
await db.exec('reset role; set role anon')
assert.equal(await reply(final, 'accepted'), true)
await login(b.user)
await assert.rejects(confirm(final))
await login(a.user)
await assert.rejects(confirm(final, 'x'.repeat(61)))
assert.equal(await value('select status from vd_requests'), 'Preventivo')
assert.equal(await value('select count(*) from trips'), 0)
const trip = await confirm(final)
assert.equal(await value('select trip_id from vd_requests'), trip)
assert.equal(await value('select status from vd_requests'), 'Confermata')
assert.equal(await read(final), null)
await assert.rejects(confirm(final))
assert.equal(await value('select count(*) from trips'), 1)
assert.equal(await value('select count(*) from vd_pending_replies'), 0)
assert.equal(await value('select count(*) from vd_proposal_replies'), 3)
await db.close()
console.log('PASS: Alba/Bora, anonymous access, snapshot, rotation, expiry, revocation and confirmation')
