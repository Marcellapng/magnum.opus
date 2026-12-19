'use strict'
const {chromium,webkit} = require('playwright')
const {read}=require('../tools/build.cjs')
const assert=require('node:assert/strict')
const pageHtml=read('dist/index.html')
const real='https://marcella.solutions/magnum-opus'
const local='https://example.test/magnum-opus'
const web=process.argv.includes('--webkit')
async function test(browser,origin,kind) {
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,serviceWorkers:'block'})
  page.setDefaultTimeout(7500)
  const errors=[],hits=[]
  page.on('pageerror',err=>errors.push(err.message))
  await page.route('**/*',r=>{
    const url=r.request().url()
    if(url.startsWith('blob:'))return r.continue()
    if(url===local+'/blocked')return r.fulfill({contentType:'text/html',body:'<iframe sandbox="allow-scripts allow-same-origin" width="370" height="780" src="'+local+'"></iframe>'})
    if(url.split('?')[0]===origin)return r.fulfill({contentType:'text/html; charset=utf-8',body:pageHtml})
    if(url.startsWith('https://mc.yandex.ru/')){
      hits.push(url)
      return r.fulfill({contentType:'application/javascript',body:''})
    }
    if(url.startsWith(origin+'/'))return r.fulfill({status:503,body:''})
    errors.push(url.slice(0,100))
    return r.abort()
  })
  if(kind==='opt-out')await page.addInitScript(()=>localStorage.setItem('marcella:metrika','off'))
  if(kind==='share')await page.addInitScript(()=>{
    Object.defineProperty(navigator,'share',{value:async d=>{window.shared=d}})
  })
  if(kind==='blocked'){
    let downloads=0
    page.on('download',()=>downloads++)
    await page.goto(local+'/blocked')
    const frame=page.frameLocator('iframe')
    await frame.locator('#save').tap()
    await frame.locator('#viewPNG').tap()
    const img=frame.locator('#pngImage')
    await img.evaluate(i=>i.decode())
    assert(await img.isVisible())
    assert.equal(await img.evaluate(i=>i.naturalWidth),1080)
    assert.equal(downloads,0)
  } else {
    await page.goto(origin+'?utm_source=github&utm_content=readme')
    await page.waitForFunction(()=>document.querySelector('#wx-temp').textContent==='Нет связи')
    assert(await page.isHidden('#opusMeter'))
    assert(await page.isHidden('#opusThanks'))
    if(kind==='share'){
      await page.locator('#opusSend').tap()
      await page.waitForFunction(()=>!!window.shared)
      assert.equal(await page.evaluate(()=>window.shared.url),real)
      assert.equal(await page.evaluate(()=>window.shared.text),'нашел сайт.\nодин смотреть боюсь.')
    }
    if(kind==='github'){
      assert.equal(hits.length,1)
      assert.equal(await page.evaluate(()=>window.ym.a[0][2].params.magnum_opus),'github')
      assert.match(await page.getAttribute('#pop a','href'),/utm_content=return_github/)
      await page.evaluate(()=>{
        const link=document.querySelector('#pop a')
        link.addEventListener('click',e=>e.preventDefault(),{once:true})
        link.dispatchEvent(new MouseEvent('click',{ctrlKey:true,cancelable:true,bubbles:true,button:1}))
      })
      assert.equal(await page.evaluate(()=>window.ym.a.at(-1)[2]),'magnum_return')
    }else {
      assert.equal(hits.length,0)
      assert(await page.evaluate(()=>typeof window.ym==='undefined'))
    }
  }
  assert.deepEqual(errors,[])
  await page.close()
  console.log('PASS',kind)
}
;(async()=>{
  const b=await (web?webkit:chromium).launch(web?{}:{channel:process.env.CHROME_CHANNEL||undefined})
  try{
    if(!web)await test(b,local,'blocked')
    await test(b,local,'share')
    await test(b,real,'github')
    await test(b,real,'opt-out')
  }finally{await b.close()}
})().catch(err=>{console.error(err.stack.slice(0,800));process.exitCode=1})
