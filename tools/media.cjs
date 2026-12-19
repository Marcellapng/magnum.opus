'use strict'
const fs = require('node:fs')
const path = require('node:path')
const { createHash } = require('node:crypto')
const manifest = require('../tests/media.json')
const target = path.resolve(__dirname,'../media')
const base = 'https://marcella.solutions/magnum-opus'
const sha = data=>createHash('sha256').update(data).digest('hex')

async function collect(load, readImage) {
  // Read only opaque base64 blocks. Never run code from the reference document.
  const html = (await load('index.html')).toString('utf8')
  const blocks = new Map()
  for (const [encoded] of html.matchAll(/[A-Za-z0-9+/=]{200,}/g)) {
    const file = Buffer.from(encoded,'base64')
    blocks.set(sha(file),file)
  }
  const files = new Map()
  for (const [name,digest] of Object.entries(manifest)) {
    if (!/^(?:memes\/[a-f0-9]{40}\.jpg|cards\/[1-6]\.jpg|wolf\.mp3|call\.gif|hamster\.gif|cast\.webp|lipstick\.png)$/.test(name))
      throw Error('Unexpected resource: '+name)
    const external = 'media/'+digest.slice(0,20)+path.extname(name)
    const bytes = readImage && name !== 'wolf.mp3' ? readImage(name) :
      name.startsWith('memes/') ? await load(name) : blocks.get(digest)
      || (html.includes('/magnum-opus/'+external) && await load(external))
    if (!bytes || sha(bytes)!==digest) throw Error('Missing or changed asset: '+name)
    files.set(name,bytes)
  }
  const wx = 'weather/surgut.json'
  try {
    const bytes = await load(wx)
    const data = JSON.parse(bytes.toString('utf8'))
    if (!Number.isFinite(data.updated) || !Array.isArray(data.hours) || !data.hours.length ||
        !data.hours.every(row => Array.isArray(row) && typeof row[2] === 'string' &&
          [0,1,3,4].every(n => Number.isFinite(row[n])))) throw Error('Missing hourly weather')
    files.set(wx,bytes)
  } catch {
    // The local HTTP server will retry. An unavailable forecast must not block the studio.
    files.set(wx,Buffer.from('{"updated":0,"hours":[]}'))
  }
  const visitors='visitors/summary.json'
  try {
    const data=JSON.parse(await load(visitors))
    if(validSummary(data)) files.set(visitors,Buffer.from(JSON.stringify(data)))
  } catch { /* A missing public counter must never block the poster. */ }
  return files
}
function validSummary(v) {
  return v?.counter===115152118 && [v.today,v.total,v.asOf].every(Number.isSafeInteger) &&
    v.today>=0 && v.today<=v.total && v.asOf>=1750000000 && v.asOf*1000<=Date.now()+60000 &&
    new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Moscow'}).format(v.asOf*1000)===v.date
}
async function run(source) {
  if (!source) throw Error('Specify a local mirror folder or --site')
  if (fs.existsSync(target)) throw Error('media/ already exists. Import into a fresh copy.')
  async function load(name) {
    if(source!=='--site') return fs.readFileSync(path.resolve(source,name))
    const response = await fetch(name==='index.html' ? base : base+'/'+name,
      {signal:AbortSignal.timeout(20000),redirect:'error'})
    if (!response.ok) throw Error(name+' HTTP '+response.status)
    return Buffer.from(await response.arrayBuffer())
  }
  const files = await collect(load, source==='--site'
    ? name=>fs.readFileSync(path.join(__dirname,'../assets',name))
    : undefined)
  fs.mkdirSync(target)
  for(const [name,bytes] of files) {
    const file=path.join(target,name)
    fs.mkdirSync(path.dirname(file),{recursive:true})
    fs.writeFileSync(file,bytes,{flag:'wx'})
  }
  console.log('Проверено файлов по SHA-256 — '+Object.keys(manifest).length+'.')
  if (!JSON.parse(files.get('weather/surgut.json')).hours.length)
    console.warn('Сургут временно недоступен. Запуск продолжается.')
}
if (require.main===module) run(process.argv[2]).catch(e=>{console.error(e.message); process.exitCode=1})
module.exports={collect,run,validSummary}
