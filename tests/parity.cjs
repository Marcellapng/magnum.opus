'use strict'
const fs = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')
const { chromium } = require('playwright')
const { root, hash, mediaBundle, read } = require('../tools/build.cjs')
const base = 'https://marcella.solutions/magnum-opus'
const { memes } = mediaBundle()
const output = path.join(root,'reports')
const now = Date.parse('2026-12-18T14:00:00Z')
const weather = {
  updated: now/1000 - 60,
  hours: [0,3,6,9].map(n=>[now/1000 + n*3600, -11-n, 'cloudy', 4.1, 87])
}

async function capture(browser, html, width, version) {
  const page = await browser.newPage({viewport:{width,height:width===390 ? 844 : 920}, serviceWorkers:'block'})
  const errors = []
  page.on('pageerror', e=>errors.push(e.message))
  await page.route('**/*', route=>{
    const url = route.request().url()
    if (url === base) return route.fulfill({contentType:'text/html; charset=utf-8',body:html})
    for(const {file,type} of Object.values(require('../tools/build.cjs').webFiles()))
      if(url===base+'/media/'+file)return route.fulfill({path:path.join(root,'dist/media',file),contentType:type})
    if (url === base+'/weather/surgut.json') return route.fulfill({json:weather})
    if (url === base+'/visitors/summary.json') return route.fulfill({
      headers:{Date:new Date(now).toUTCString()},
      json:{counter:115152118,asOf:now/1000-60,date:'2026-12-18',today:6753,total:11504}
    })
    if (url === base+'/memes/list.json') return route.fulfill({json:Object.keys(memes)})
    if (Object.keys(memes).some(name=>url===base+'/memes/'+name))
      return route.fulfill({path:path.join(root,'media/memes',url.split('/').pop())})
    if (url.startsWith('https://mc.yandex.ru/')) return route.fulfill({contentType:'application/javascript',body:''})
    errors.push(url.slice(0,90))
    return route.abort()
  })
  await page.clock.install({time:now-60000})
  await page.clock.pauseAt(now)
  await page.addInitScript(()=>{
    let seed=88
    Math.random=()=> (seed = seed*16807%2147483647)/2147483647
  })
  await page.goto(base)
  await page.evaluate(async()=>{ await document.fonts.ready; await sprites.decode() })
  await page.locator('#wx-next time').first().waitFor({state:'attached',timeout:4500})
  await page.locator('#opusMeter:not([hidden])').waitFor({state:'attached',timeout:4500})
  await page.addStyleTag({content:'*, *::before, *::after { animation-play-state:paused!important; transition:none!important }'})
  const frames={}
  async function frame(name) {
    await page.clock.runFor(100)
    await page.evaluate(()=>document.getAnimations().forEach(a=>{if(a instanceof CSSAnimation){a.pause();a.currentTime=0}else a.finish()}))
    if (name==='egg') assert(await page.evaluate(()=>document.querySelector('#game').getBoundingClientRect().left < 30))
    await page.waitForTimeout(140) // Allow the compositor to present the new scroll position.
    frames[name]=hash(await page.screenshot({path:path.join(output,width+'-'+name+'-'+version+'.png'),fullPage:true}))
  }
  await frame('home')
  await page.evaluate(()=>{for(let i=0;i<10;i++)document.querySelector('#cost').click()})
  await frame('debt')
  if(width===390) {
    await page.evaluate(()=>{ const a=document.querySelector('#album'); a.scrollTo({left:a.scrollWidth,behavior:'instant'}); a.dispatchEvent(new Event('scroll')) })
    await page.clock.runFor(100)
    assert(await page.locator('body.playing').count())
    await frame('egg')
  }
  assert.deepEqual(errors,[])
  await page.close()
  return frames
}
async function run() {
  if(!process.argv[2]) throw Error('Provide the saved HTML from 2026-12-18')
  const reference=fs.readFileSync(process.argv[2])
  assert.equal(hash(reference),'d7dc04f89a163530b6214509c92b4001d4462ebd8b479938c8aeb053c6c1029f')
  fs.mkdirSync(output,{recursive:true})
  const browser=await chromium.launch({channel:process.env.CHROME_CHANNEL||undefined,args:['--mute-audio','--disable-accelerated-2d-canvas','--disable-gpu']})
  try {
    const report={}
    for(const width of [1440,390]) {
      const original=await capture(browser,reference,width,'site')
      // The archived desktop CSS removed the second panel. A scrollable layer
      // changes Chrome's rasterization. Retain the unmodified reference too.
      const expected=width===1440 ? await capture(browser,
        reference.toString('utf8').replace('</style>','#game{display:block}</style>'),
        width,'site-with-egg') : original
      const actual=await capture(browser,read('dist/index.html'),width,'yopta')
      report[width]={original,expected,actual}
      assert.equal(actual.home,original.home)
      if(width===1440) console.log(width,'debt vs archive',original.debt===actual.debt?'identical':'DIFF')
      for(const key of Object.keys(expected)) console.log(width,key,expected[key]===actual[key]?'identical':'DIFF')
    }
    fs.writeFileSync(path.join(output,'parity.json'),JSON.stringify(report,null,2))
    for (const {expected,actual} of Object.values(report)) assert.deepEqual(actual,expected)
  } finally {await browser.close()}
}
run().catch(e=>{console.error(e.stack.slice(0,950));process.exitCode=1})
