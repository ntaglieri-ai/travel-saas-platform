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
await db.exec(readFileSync('supabase/migrations/20261220000100_agency_isolation.sql','utf8'))
await db.exec(readFileSync('supabase/migrations/20261221000200_platform.sql','utf8'))
await db.exec(`insert into auth.users values ('${root}'),('${u}');insert into vd_private.platform_admins values ('${root}')`)
await login(root)
assert.equal(await value('select vd_is_platform_admin()'),true)
assert.equal(await value('select count(*) from vd_my_agencies()'),0)
const agency=await value("select vd_new_agency('Agenzia test')")
assert.equal(await value('select role from vd_my_agencies()'),'platform_admin')
assert.equal(await value('select count(*) from agency_members'),0)
await db.exec(`reset role; insert into agency_members values ('${agency}','${u}','owner')`)
await login(u)
assert.equal(await value('select vd_is_platform_admin()'),false)
await assert.rejects(value("select vd_new_agency('Test')"),{code:'42501'})
await db.exec('reset role; set role anon')
await assert.rejects(value("select vd_new_agency('Test')"),{code:'42501'})
await db.close()
console.log('PASS: platform admin with no agencies, creation, access denied to agency owner and anonymous users')
