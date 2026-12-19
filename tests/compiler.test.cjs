'use strict'
const {test} = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const {root, hash, read, compile, modules, mediaBundle, fingerprint} = require('../tools/build.cjs')
const {createServer} = require('../tools/serve.cjs')
const expected = require('./ast.json')
process.env.OFFLINE = '1'

for(const mod of modules) {
  test(mod + ' matches its reference syntax tree',()=>{
    assert.equal(fingerprint(compile(mod)),expected[mod])
  })
}
test('only YoptaScript supplies executable client code',()=>{
  const src = fs.readdirSync(path.join(root,'src')).sort()
  assert.deepEqual(src,['index.html','style.css',...modules.map(n=>n+'.yopta')].sort())
  const template=read('src/index.html')
  assert.doesNotMatch(template,/\son[a-z]+\s*=|javascript:/i)
  assert.deepEqual(template.match(/<script\b[^>]*>/gi),['<script type="application/ld+json">','<script type="application/json" id="snapshot">'])
  assert.equal(JSON.parse(template.match(/<script type="application\/ld\+json">(.+?)<\/script>/)[1])['@type'],'WebPage')
  const built=read('dist/index.html')
  assert.deepEqual([...built.matchAll(/<script data-module="(\w+)">/g)].map(m=>m[1]),modules)
  const media=require('../tools/build.cjs').mediaValues(mediaBundle().media,false)
  for(const name of modules) {
    const js=compile(name).replace(/@@([\w./-]+)@@/g,(_,key)=>media[key])
    assert(built.includes('<script data-module="'+name+'">\n'+js+'</script>'))
  }
})
test('all original media are present and fingerprinted',()=>{
  const {media,memes}=mediaBundle()
  assert.equal(Object.keys(media).length,11)
  assert.equal(Object.keys(memes).length,3)
  const html=read('dist/portable.html')
  for(const item of [...Object.values(media),...Object.values(memes)]) assert(html.includes(item))
})
test('import reconstructs the original kit and detects broken media', async()=>{
  const {collect}=require('../tools/media.cjs')
  const load=name=>fs.readFileSync(path.join(root,name==='index.html'?'dist/portable.html':'media/'+name))
  const files=await collect(load)
  const webFiles=await collect(name=>name==='index.html'||name.startsWith('media/')
    ? fs.readFileSync(path.join(root,'dist',name)) : load(name))
  assert.deepEqual(webFiles,files)
  const packaged=await collect(name=>{
    if(name.startsWith('memes/')) throw Error('Unexpected image request')
    return load(name)
  },name=>fs.readFileSync(path.join(root,'assets',name)))
  assert.deepEqual(packaged, files)
  await assert.rejects(collect(load,()=>Buffer.from('broken')),/changed asset/)
  assert.equal(files.size,files.has('visitors/summary.json')?16:15)
  for (const [name,bytes] of files) {
    if(name.endsWith('.json')) assert.deepEqual(JSON.parse(bytes),JSON.parse(load(name)))
    else assert.deepEqual(bytes,load(name))
  }
  await assert.rejects(collect(name=>name.startsWith('memes/') ? Buffer.from('broken') : load(name)),/changed asset/)
  const noWeather=await collect(name=>{
    if (name.startsWith('weather/')) throw Error('Forecast unavailable')
    return load(name)
  })
  assert.deepEqual(JSON.parse(noWeather.get('weather/surgut.json')),{updated:0,hours:[]})
  assert.deepEqual(noWeather.get('wolf.mp3'),files.get('wolf.mp3'))
})
test('local HTTP server exposes only page, forecast and approved images', async()=>{
  const server=createServer()
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
  const get=(route,options)=>fetch('http://127.0.0.1:'+server.address().port+route,options)
  try {
    const base='/magnum-opus'
    const files=require('../tools/build.cjs').webFiles()
    assert.equal(Object.keys(files).length,9)
    for (const [name,{file,type}] of Object.entries(files)) {
      const url=base+'/media/'+file
      assert(read('dist/index.html').includes(url))
      assert(!read('dist/portable.html').includes(url))
      const result=await get(url)
      assert.equal(result.headers.get('content-type'),type)
      assert.equal(hash(Buffer.from(await result.arrayBuffer())),require('./media.json')[name])
    }
    assert.equal(hash(await (await get(base)).text()),hash(read('dist/index.html')))
    assert.deepEqual(await (await get(base+'/weather/surgut.json')).json(),mediaBundle().weather)
    const meter=await get(base+'/visitors/summary.json')
    assert.equal(meter.status,mediaBundle().visitors?200:503)
    assert.deepEqual(await meter.json(),mediaBundle().visitors)
    const list=await (await get(base+'/memes/list.json')).json()
    assert.deepEqual(list,Object.keys(mediaBundle().memes))
    for (const id of list) {
      const file='memes/'+id
      const r=await get(base+'/'+file)
      assert.equal(hash(Buffer.from(await r.arrayBuffer())),require('./media.json')[file])
    }
    for (const url of ['/package.json','/.git/config','/media/wolf.mp3',base+'/memes/x.jpg'])
      assert.equal((await get(url)).status,404)
    assert.equal((await get(base,{method:'POST'})).status,405)
  } finally {server.close()}
})
