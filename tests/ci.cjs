'use strict'
// Isolate fixtures from the real kit, including in an existing checkout.
const fs=require('node:fs')
const path=require('node:path')
const {execFileSync}=require('node:child_process')
const {root, hash}=require('../tools/build.cjs')
const reports=path.join(root,'reports')
fs.mkdirSync(reports,{recursive:true})
const work=fs.mkdtempSync(path.join(reports,'ci-'))
const write=(name,body)=>{
  const file=path.join(work,name)
  fs.mkdirSync(path.dirname(file),{recursive:true})
  fs.writeFileSync(file,body)
}
const run=(...args)=>execFileSync(process.execPath,args,{cwd:work,env:{...process.env,OFFLINE:'1'},stdio:'inherit'})
try{
  for(const name of ['tools','tests','src'])fs.cpSync(path.join(root,name),path.join(work,name),{recursive:true})
  const manifest=require('./media.json')
  const original=Object.entries(manifest)
  if(original.length!==14 || original.some(([p,h])=>!/^(?:cards\/[1-6]\.jpg|memes\/[a-f0-9]{40}\.jpg|cast\.webp|wolf\.mp3|lipstick\.png|hamster\.gif|call\.gif)$/.test(p)||!/^[a-f0-9]{64}$/.test(h)))
    throw Error('Invalid production manifest')
  // 1x1 transparent GIF, or an empty PCM WAV. Audio playback is tested manually.
  const gif=Buffer.from('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7','base64')
  const wav=Buffer.from('524946462400000057415645666d74201000000001000100401f0000401f0000010008006461746100000000','hex')
  const testManifest={}
  for(const [name] of original){
    const data=Buffer.concat([name.endsWith('.mp3')?wav:gif,Buffer.alloc(180),Buffer.from(name)])
    write('media/'+name,data)
    if (name!=='wolf.mp3') write('assets/'+name,data)
    testManifest[name]=hash(data)
  }
  write('tests/media.json',JSON.stringify(testManifest))
  const hour=Math.floor(Date.now()/3600000)*3600
  write('media/weather/surgut.json',JSON.stringify({updated:hour,hours:[[hour,-12,'cloudy',4,80]]}))
  write('media/visitors/summary.json',JSON.stringify({counter:115152118,asOf:hour,total:10123,today:123,
    date:new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Moscow'}).format(hour*1000)}))
  run('tools/build.cjs')
  run('--test','tests/compiler.test.cjs')
  if (process.argv[2] === '--linux') {
    fs.copyFileSync(path.join(root,'package.json'),path.join(work,'package.json'))
    fs.symlinkSync(path.join(root,'node_modules'),path.join(work,'node_modules'),'dir')
    run('tests/linux/start.test.cjs')
  } else {
    for(const name of ['browser','limits'])run('tests/'+name+'.cjs',...process.argv.slice(2))
  }
}finally{
  // Only the unique sandbox created by this invocation.
  if(path.dirname(work)===reports && path.basename(work).startsWith('ci-'))
    fs.rmSync(work,{recursive:true,force:true})
}
