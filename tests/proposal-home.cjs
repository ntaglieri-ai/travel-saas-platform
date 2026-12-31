const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const ts = require('typescript')
const React = require('react')
const { renderToStaticMarkup } = require('react-dom/server')
function load(id, dir = process.cwd()) {
  if (id.endsWith('.css')) return {}
  if (!id.startsWith('.') && !id.startsWith('@/')) return require(id)
  const file = path.resolve(dir, id.startsWith('@/') ? process.cwd() + '/' + id.slice(2) : id)
  const src = fs.readFileSync(file + (fs.existsSync(file + '.tsx') ? '.tsx' : '.ts'), 'utf8')
  const m = {}
  new Function('exports', 'require', ts.transpileModule(src, { compilerOptions: {
    module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022,
  } }).outputText)(m, x => load(x, path.dirname(file)))
  return m
}
const { ProposalCard } = load('./app/proposta/card')
const data = { brand: {name: 'Matis Travel'}, title: 'Santorini', confirmation: true,
  program: 'Giorno 1 – Oia\nPasseggiata', people: 2, amount: 0, expires: '2027-01-07' }
const render = (preview, amount) => renderToStaticMarkup(React.createElement(ProposalCard,
  { data: {...data, amount}, preview }, 'La tua risposta'))
const operator = render(true, 0)
assert.doesNotMatch(operator, /La tua risposta|Accetto la proposta|Chiedo modifiche|Totale viaggio/)
assert.match(operator, /mt-gallery/)
assert.equal((operator.match(/<img /g) || []).length, 4)
assert.match(render(true, 2490), /2\.?490,00/)
const client = render(false, 2490)
assert.match(client, /La tua risposta/)
assert.equal((client.match(/2\.?490,00/g) || []).length, 1)
console.log('PASS: Matis operator preview, client response, totals and Santorini photos')

// Exercise the server action with an in-memory substitute for the PostgREST client.
async function directDraft() {
  const agency = crypto.randomUUID()
  const records = { vd_pending_replies: [], vd_clients: [], vd_requests: [], vd_proposals: [] }
  const db = {
    from(table) {
      let rows = records[table]
      return {
        select() { return this }, limit() { return {} },
        insert(row) {
          if (rows.some(x => x.id === row.id)) return {error:{code:'23505'}}
          rows.push(row)
          return {}
        },
        eq(key, value) { rows = rows.filter(x => x[key] === value); return this },
        match(values) { for (const [k,v] of Object.entries(values)) this.eq(k,v); return this },
        single() { return {data: rows[0]} },
        maybeSingle() { return this.single() },
      }
    },
    rpc(name, args) {
      assert.equal(name, 'vd_publish_proposal')
      const token = crypto.randomUUID()
      records.vd_proposals.push({agency_id:agency, request_id:args.p_request, body:args.p_body, token})
      return {data:token}
    },
  }
  const code = fs.readFileSync('app/proposta/actions.ts','utf8')
  const api = {}
  new Function('exports','require',ts.transpileModule(code, {compilerOptions:{
    module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,
  }}).outputText)(api, id => id === '@/lib/proposal-fields' ? load(id) : ({staffContext:async()=>({db,agency:{id:agency}})}))
  const customer = {id:crypto.randomUUID(),existing:false,name:'Test',phone:'',email:'test@example.org'}
  const body = {...data,amount:2490,expires:new Date(Date.now()+604800000).toISOString().slice(0,10)}
  const id = crypto.randomUUID()
  const create = () => api.createProposal(agency,id,customer,body)
  assert.ok((await api.createProposal('other',id,customer,body)).error)
  assert.ok((await api.createProposal(agency,id,customer,{...body,amount:0})).error)
  assert.equal(records.vd_clients.length,0)
  const results = await Promise.all([create(),create()])
  assert.ok(results.some(r=>r.token))
  assert.equal((await create()).token,records.vd_proposals[0].token)
  assert.equal(records.vd_proposals.length,1)
  assert.ok((await api.createProposal(agency,crypto.randomUUID(),{...customer,existing:true},body)).token)
  assert.equal(records.vd_clients.length,1)
  assert.equal(records.vd_requests.length,2)
  for (const amount of [0, -1, NaN, 0.001, Infinity]) {
    assert.ok((await api.publish(agency,id,{...body,amount})).error)
  }
  assert.ok((await api.createProposal(agency,crypto.randomUUID(),{...customer,email:''},body)).error)
  const sparse = {...body,title:'',program:'',expires:'',people:0,photo:'http://example.org'}
  const {prepareProposal,confirmSharing} = load('@/lib/proposal-fields')
  let prompts = 0
  global.window = {confirm: msg => { prompts++; assert.match(msg,/Foto di copertina/); return false }}
  assert.equal(confirmSharing(prepareProposal(sparse).missing),false)
  assert.equal(confirmSharing(prepareProposal({...body,included:'Hotel',excluded:'Extra'}).missing),true)
  assert.equal(prompts,1)
  delete global.window
  assert.ok((await api.createProposal(agency,crypto.randomUUID(),{...customer,existing:true},sparse)).token)
  const saved = records.vd_proposals.at(-1).body
  assert.ok(saved.title && saved.program && saved.expires && saved.people)
  assert.equal(saved.photo,'')
  console.log('PASS: new and existing clients, parallel submits, retries, validation and agency isolation')
}
directDraft().catch(e=>{ console.error(e); process.exitCode=1 })
