'use strict'
const {spawnSync} = require('node:child_process')
const fs = require('node:fs')
const path = require('node:path')
const images = require('./images.json')
const root = path.resolve(__dirname, '../..')
const requested = [...new Set(process.argv.slice(2))]
const targets = requested.length ? requested : Object.keys(images)
if (!targets.every(name => Object.hasOwn(images,name))) {
  console.error('Choose from: '+Object.keys(images).join(', '))
  process.exit(2)
}
const reports = path.join(root,'reports','linux')
fs.mkdirSync(reports,{recursive:true})
const dir = fs.mkdtempSync(path.join(reports,'run-'))
console.log('Reports: '+path.relative(root,dir))
const results = []
for (const name of targets) {
  const image = images[name]
  console.log('\nTesting '+image)
  const dest = path.relative(root,path.join(dir,name)).split(path.sep).join('/')
  const run = spawnSync('docker',[
    'buildx','build','--platform','linux/amd64','--progress','plain',
    '--no-cache-filter','verify','-f','tests/linux/check.Dockerfile',
    '--build-arg','DISTRO='+image,'--output','type=local,dest='+dest,'.'
  ],{cwd:root,stdio:'inherit'})
  try {
    if(run.error) throw run.error
    if(run.status!==0) throw Error('docker buildx exited with '+(run.signal||run.status))
    const {node,arch,os} = JSON.parse(fs.readFileSync(path.join(dir,name,'result.json'),'utf8'))
    const field = key => os.split('\n').find(line=>line.startsWith(key+'='))?.slice(key.length+1).replace(/^"|"$/g,'')
    const expected = name==='mint' ? 'ubuntu' : name
    if(field('ID')!==expected || arch!=='x64' || !node.startsWith('v22.'))
      throw Error('Unexpected image or runtime: '+os+' '+arch+' '+node)
    results.push({name,image,system:field('PRETTY_NAME'),version:field('VERSION_ID'),node,arch,pass:true})
  } catch (error) {
    console.error(name+': '+error.message)
    results.push({name,image,pass:false,error:error.message})
    process.exitCode = 1
  }
  fs.writeFileSync(path.join(dir,'summary.json'),JSON.stringify(results,null,2)+'\n')
}
console.table(results,['name','system','node','arch','pass'])
