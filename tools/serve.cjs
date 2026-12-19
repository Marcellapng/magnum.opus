'use strict'
const http = require('node:http')
const fs = require('node:fs')
const path = require('node:path')
const {root, read, webFiles} = require('./build.cjs')

const route = '/magnum-opus'
const weatherPath = route + '/weather/surgut.json'
const statsPath = route + '/visitors/summary.json'
const {validSummary} = require('./media.cjs')
let stats = null, nextRead = 0, statsRequest
try {
  const saved = JSON.parse(read('media/visitors/summary.json'))
  if(validSummary(saved)) stats = saved
} catch { /* Optional local snapshot. */ }
async function visitors() {
  if(process.env.OFFLINE==='1') return stats
  if(statsRequest) return statsRequest
  if(Date.now()<nextRead) return stats
  nextRead = Date.now()+300000
  statsRequest = (async()=>{
    try {
      const r=await fetch('https://marcella.solutions'+statsPath,{signal:AbortSignal.timeout(4500),redirect:'error'})
      if(r.ok){
        const v=await r.json()
        if(validSummary(v)&&(!stats||stats.asOf<=v.asOf)) stats=v
      }
    } catch { /* Keep last good public value. */ }
    return stats
  })()
  try {return await statsRequest} finally {statsRequest=null}
}
const cache = path.join(root, 'media/weather/surgut.json')
let lastAttempt = 0
let pending
async function forecast() {
  if (process.env.OFFLINE === '1') return fs.readFileSync(cache)
  if (pending) await pending
  else if (Date.now() - lastAttempt >= 15 * 60 * 1000) {
    lastAttempt = Date.now()
    pending = (async () => {
      try {
        const response = await fetch('https://marcella.solutions' + weatherPath,
          {signal: AbortSignal.timeout(4500), redirect:'error'})
        if (!response.ok) throw new Error('HTTP ' + response.status)
        const data = await response.json()
        if (!Number.isFinite(data.updated) || !Array.isArray(data.hours) ||
            !data.hours.length || !data.hours.every(row => Array.isArray(row) &&
              typeof row[2] === 'string' && [0,1,3,4].every(n => Number.isFinite(row[n]))))
          throw new Error('Invalid forecast')
        if (data.updated >= JSON.parse(fs.readFileSync(cache)).updated) {
          fs.writeFileSync(cache + '.tmp', JSON.stringify(data))
          fs.renameSync(cache + '.tmp', cache)
        }
      } catch (err) {
        console.warn('Using saved weather:', err.message)
      } finally { pending = null }
    })()
    await pending
  }
  return fs.readFileSync(cache)
}
function createServer() {
  const names = Object.keys(JSON.parse(read('tests/media.json')))
    .filter(n => /^memes\/[a-f0-9]{40}\.jpg$/.test(n)).map(n => path.basename(n))
  const page = fs.readFileSync(path.join(root, 'dist/index.html'))
  const files = new Map(Object.values(webFiles()).map(asset=>[route+'/media/'+asset.file,asset]))
  return http.createServer(async (req,res) => {
    const reply = (type,body,status=200) => {
      res.writeHead(status, {'Content-Type':type, 'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'})
      res.end(body)
    }
    try {
      if (!['GET','HEAD'].includes(req.method)) return reply('text/plain','Method not allowed',405)
      const url = new URL(req.url,'http://127.0.0.1').pathname
      if (['/',route,route+'/','/index.html'].includes(url)) return reply('text/html; charset=utf-8',page)
      if (url === weatherPath) return reply('application/json', await forecast())
      const asset = files.get(url)
      if (asset) return reply(asset.type,fs.readFileSync(path.join(root,'dist/media',asset.file)))
      if (url === statsPath) {
        const value = await visitors()
        return reply('application/json',JSON.stringify(value),value?200:503)
      }
      if (url === route+'/memes/list.json') return reply('application/json', JSON.stringify(names))
      if (names.some(n=>url===route+'/memes/'+n))
        return reply('image/jpeg', fs.readFileSync(path.join(root,'media/memes',path.basename(url))))
      return reply('text/plain','Not found',404)
    } catch { reply('text/plain','Service unavailable',503) }
  })
}
function start() {
  const port = Number(process.env.PORT || 8813)
  const server = createServer()
  server.once('error',e=>{
    console.error(e.code==='EADDRINUSE' ? 'Порт '+port+' занят. Закройте предыдущий запуск или задайте PORT.' : e.message)
    process.exitCode = 1
  })
  return server.listen(port,'127.0.0.1',()=>console.log('http://127.0.0.1:'+server.address().port+route))
}
if (require.main === module) start()
module.exports = {createServer, start}
