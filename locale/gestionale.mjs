import { randomBytes, createHmac } from 'node:crypto'
import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync, openSync, closeSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { createInterface } from 'node:readline/promises'
import { Writable } from 'node:stream'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
process.chdir(fileURLToPath(new URL('.', import.meta.url)))
const dir = join(homedir(), '.gestionale-agenzia'),
  envPath = join(dir, 'config.env')
const mode = process.argv[2] || 'avvia'
function jwt(secret, role, ttl) {
  const part = (obj) => Buffer.from(JSON.stringify(obj)).toString('base64url')
  const now = Math.floor(Date.now() / 1000)
  const body = part({ alg: 'HS256', typ: 'JWT' }) + '.' + part({ role, iss: 'supabase', iat: now, exp: now + ttl })
  return body + '.' + createHmac('sha256', secret).update(body).digest('base64url')
}
const random = () => randomBytes(32).toString('hex')
const secret = random()
const config =
  mode === 'verifica' || !existsSync(envPath)
    ? {
        DB_PASS: random(),
        AUTH_PASS: random(),
        REST_PASS: random(),
        JWT_SECRET: secret,
        ANON: jwt(secret, 'anon', 315360000),
      }
    : Object.fromEntries(
        readFileSync(envPath, 'utf8')
          .trim()
          .split(/\r?\n/)
          .map((x) => x.split('=')),
      )
function run(args, input, output) {
  const r = spawnSync(
    'docker',
    ['compose', '--project-name', 'gestionale-agenzia', '--file', 'compose.yaml', ...args],
    {
      env: { ...process.env, ...config, COMPOSE_DISABLE_ENV_FILE: '1' },
      stdio: [input ? 'pipe' : 'inherit', output ?? 'inherit', 'inherit'],
      input,
      encoding: 'utf8',
    },
  )
  if (r.status !== 0) throw Error('Operazione Docker non riuscita. Controlla il motore e i servizi locali.')
  return r.stdout?.trim()
}
const sql = (q) =>
  run(
    ['exec', '-T', 'db', 'psql', '-X', '-qAt', '-v', 'ON_ERROR_STOP=1', '-U', 'postgres', '-d', 'postgres'],
    q,
    'pipe',
  )
const read = (p) => readFileSync(p, 'utf8')
function schema() {
  const files = readdirSync('../supabase/migrations')
    .filter((x) => x.endsWith('.sql'))
    .sort()
  return [
    'begin;',
    read('base.sql'),
    ...files.map((x) => read('../supabase/migrations/' + x)),
    "notify pgrst,'reload schema';commit;",
  ].join('\n')
}
async function owner() {
  const io = createInterface({ input: process.stdin, output: process.stdout })
  const name = (await io.question('Nome agenzia: ')).trim()
  const email = (await io.question('Email amministratore locale: ')).trim().toLowerCase()
  io.close()
  if (!process.stdin.isTTY || name.length < 2 || name.length > 80 || !/^\S+@\S+\.\S+$/.test(email))
    throw Error('Inserisci nome ed email validi in un terminale interattivo.')
  const hidden = createInterface({
    input: process.stdin,
    output: new Writable({
      write(c, e, cb) {
        cb()
      },
    }),
    terminal: true,
  })
  process.stdout.write('Password locale (12–64 caratteri, non visibile): ')
  const password = await hidden.question('')
  process.stdout.write('\nRipeti password: ')
  const again = await hidden.question('')
  hidden.close()
  console.log()
  if (password !== again || password.length < 12 || Buffer.byteLength(password) > 64)
    throw Error('Password non valide o diverse.')
  const code = `
 const cfg=JSON.parse(require('node:fs').readFileSync(0,'utf8'));
 (async()=>{
 const result=await fetch('http://auth:9999/admin/users',{method:'POST',headers:{Authorization:'Bearer '+cfg.token,'Content-Type':'application/json'},body:JSON.stringify({email:cfg.email,password:cfg.password,email_confirm:true})})
 if(!result.ok)throw Error('Creazione account locale non riuscita: '+result.status)
 console.log((await result.json()).id)
 })()`
  const id = run(
    ['exec', '-T', 'app', 'node', '-e', code],
    JSON.stringify({ email, password, token: jwt(config.JWT_SECRET, 'service_role', 120) }),
    'pipe',
  )
  if (!/^[a-f0-9-]{36}$/.test(id)) throw Error('Identificativo utente mancante.')
  const uuid = sql(
    `with a as (insert into agencies(name,slug,primary_color,accent_color) values(convert_from(decode('${Buffer.from(name).toString('hex')}','hex'),'UTF8'),'locale','#0F172A','#D97706') returning id) insert into agency_members(agency_id,user_id,role) select id,'${id}','owner' from a returning agency_id;`,
  )
  console.log('Accesso agenzia: http://127.0.0.1:3210/login?agenzia=' + uuid)
}
async function main() {
  if (mode === 'verifica') {
    schema()
    run(['config', '--quiet'])
    return
  }
  if (!existsSync(envPath)) {
    if (mode !== 'installa') throw Error('Prima esegui il comando installa.')
    mkdirSync(dir, { recursive: true, mode: 0o700 })
    writeFileSync(
      envPath,
      Object.entries(config)
        .map(([k, v]) => k + '=' + v)
        .join('\n'),
      { flag: 'wx', mode: 0o600 },
    )
  }
  if (mode === 'ferma') return run(['stop'])
  if (mode === 'backup') {
    const path = join(dir, 'backup-' + Date.now() + '.dump')
    const fd = openSync(path, 'wx', 0o600)
    try {
      run(['exec', '-T', 'db', 'pg_dump', '-U', 'postgres', '-Fc', 'postgres'], null, fd)
    } finally {
      closeSync(fd)
    }
    console.log('Copia salvata in ' + path)
    return
  }
  if (!['installa', 'avvia'].includes(mode)) throw Error('Comando non riconosciuto.')
  if (mode === 'installa') run(['build', 'app'])
  run(['up', '-d', '--wait', '--no-build', ...(mode === 'avvia' ? ['--pull', 'never'] : [])])
  if (sql("select to_regclass('public.agencies') is null;") === 't') {
    if (mode !== 'installa') throw Error('Schema assente. Esegui installa.')
    sql(schema())
  }
  if (sql('select count(*) from public.agencies;') === '0') await owner()
  const id = sql('select id from public.agencies limit 1;')
  const url = 'http://127.0.0.1:3210/login?agenzia=' + id
  for (let n = 0; n < 25; n++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(3000) })
      if (res.ok && (await res.text()).includes('Bentornato')) {
        console.log('Gestionale disponibile su ' + url)
        return
      }
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 1000))
  }
  throw Error('Verifica del portale non riuscita.')
}
main().catch((e) => {
  console.error(e.message)
  process.exitCode = 1
})
