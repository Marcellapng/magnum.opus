'use strict'
// Linux only. Exercise the real npm entry point on a random loopback port.
const {spawn} = require('node:child_process')
const fs = require('node:fs')
const assert = require('node:assert/strict')
const {test} = require('node:test')

test('npm start serves the generated page without external network access', async () => {
  const child = spawn('npm', ['start'], {
    env: {...process.env, OFFLINE:'1', PORT:'0'},
    detached:true, stdio:['ignore','pipe','inherit']
  })
  let timer
  try {
    const url = await new Promise((resolve,reject) => {
      timer=setTimeout(()=>reject(Error('Server did not start in 20s')),20000)
      child.once('error',reject)
      child.once('exit',code=>reject(Error('npm start exited: '+code)))
      let log=''
      child.stdout.on('data', chunk => {
        log += chunk
        const hit = log.match(/http:\/\/127\.0\.0\.1:\d+\/magnum-opus/)
        if (hit) resolve(hit[0])
      })
    })
    const response = await fetch(url,{signal:AbortSignal.timeout(5000)})
    assert.equal(response.status,200)
    assert.equal(await response.text(),fs.readFileSync('dist/index.html','utf8'))
  } finally {
    clearTimeout(timer)
    if(child.pid) {
      try {process.kill(-child.pid,'SIGTERM')} catch(error) {if(error.code!=='ESRCH') throw error}
    }
  }
})
