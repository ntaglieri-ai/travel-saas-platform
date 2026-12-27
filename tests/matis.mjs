import assert from 'node:assert/strict'
import { matisMembership } from '../lib/matis.ts'

const staff = {name:'Matis Travel', agency_id:'a', role:'operator'}
const other = {name:'Other', agency_id:'b', role:'platform_admin'}
assert.equal(matisMembership([]),null)
assert.equal(matisMembership([other]),null)
assert.equal(matisMembership([other,staff]),staff)
assert.equal(matisMembership([staff,{...staff,agency_id:'c'}]),null)
assert.equal(matisMembership([{...staff,role:'platform_admin'}]).agency_id,'a')
console.log('PASS Matis staff, administrator, missing and ambiguous memberships')
