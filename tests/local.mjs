import { PGlite } from '@electric-sql/pglite'
import { readFileSync, readdirSync } from 'node:fs'
import assert from 'node:assert/strict'
const db = new PGlite()
const read = (p) => readFileSync(p, 'utf8')
await db.exec(
  read('locale/roles.sql')
    .replace(/^\\getenv.*$/gm, '')
    .replace(/password :'\w+'/g, '')
    .replace('create extension if not exists pgcrypto;', ''),
)
await db.exec('create table auth.users(id uuid primary key);')
await db.exec(read('locale/base.sql'))
for (const f of readdirSync('supabase/migrations').sort())
  if (f.endsWith('.sql')) await db.exec(read('supabase/migrations/' + f))
const id = crypto.randomUUID()
await db.exec(`insert into auth.users values ('${id}');
insert into agencies(name,slug) values ('Locale','locale');
insert into agency_members select id,'${id}','owner' from agencies;
set role authenticated;
set request.jwt.claims='{"sub":"${id}"}';`)
assert.deepEqual(
  (await db.query('select name,role,vd_is_platform_admin() as platform from vd_my_agencies()')).rows,
  [{ name: 'Locale', role: 'agency_admin', platform: false }],
)
await db.exec("insert into vd_clients(agency_id,name,phone) select id,'Prova','123' from agencies")
assert.equal((await db.query('select count(*) n from vd_clients')).rows[0].n, 1)
await db.close()
console.log('PASS: standalone database, owner, CRM and role separation')
