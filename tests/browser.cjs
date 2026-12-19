// Optional browser regression tests. No production endpoints or accounts.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium, webkit, devices } = require('playwright');
const root = path.resolve(__dirname, '..');
const {memes} = require('../tools/build.cjs').mediaBundle();
const hour = Math.floor(Date.now() / 3600000) * 3600;
const forecast = {
  updated: hour,
  hours: [0, 3, 6, 9].map((n) => [hour + n * 3600, -10 + n, 'snow', 2, 80]),
};
const base = 'https://example.test/magnum-opus/';
const sdk = 'window.SC={Widget:Object.assign(()=>({bind(){},pause(){}}),{Events:{}})}';

async function check(browser, width, portable = false) {
  const mobile = width < 600;
  const ios = mobile && browser.browserType() === webkit;
  const p = await browser.newPage({
    ...(ios ? devices['iPhone 13'] : {}),
    viewport: { width, height: mobile ? 844 : 920 },
    hasTouch: mobile,
    reducedMotion: width === 320 ? 'reduce' : 'no-preference',
    acceptDownloads: true,
  });
  p.setDefaultTimeout(9000);
  const errors = [];
  await p.addInitScript(()=>{
    Object.defineProperty(navigator,'share',{configurable:true,value:undefined});
    Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async text=>{ window.copied=text }}});
  });
  if (process.env.DEBUG_TEST) {
    p.on('console', m=>console.log(m.text().slice(0,160)));
    p.on('pageerror', e=>console.log(e.message.slice(0,150)));
    p.on('requestfailed', r=>console.log(r.url().slice(0,90),r.failure().errorText));
  }
  p.on('pageerror', (e) => errors.push(e.message));
  await p.route('**/*', async (r) => {
    const url = r.request().url();
    if (url.startsWith('file:') || url.startsWith('blob:')) return r.continue();
    if (url.startsWith('https://w.soundcloud.com/player/')) {
      if (url.endsWith('api.js'))
        return r.fulfill({ contentType: 'application/javascript', body: sdk });
      return r.fulfill({ contentType: 'text/html', body: '<p>Music</p>' });
    }
    if (url === base + 'weather/surgut.json') return r.fulfill({ json: forecast });
    if (url === base+'visitors/summary.json') return r.fulfill({json:{
      counter:115152118,asOf:Math.floor(Date.now()/1000),today:2345,total:11504,
      date:new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Moscow'}).format(Date.now())
    }});

    if (url === base) return r.fulfill({ path:path.join(root,'dist/index.html') });
    for(const {file,type} of Object.values(require('../tools/build.cjs').webFiles()))
      if(url===base+'media/'+file)return r.fulfill({path:path.join(root,'dist/media',file),contentType:type});
    if (url === base+'memes/list.json') return r.fulfill({ json:Object.keys(memes) });
    if (Object.keys(memes).some(name=>url===base+'memes/'+name))
      return r.fulfill({path:path.join(root,'media/memes',url.split('/').pop())});
    errors.push('Unexpected request: ' + url.slice(0, 100));
    return r.abort();
  });
  await p.goto(portable ? pathToFileURL(path.join(root, 'dist/portable.html')).href : base);
  const click = (s) => p.locator(s).click();
  assert.deepEqual(errors, []);
  await p.waitForFunction(
    () => document.querySelector('.air') || document.body.classList.contains('paused'),
  );
  assert.deepEqual(errors, []);
  assert.equal(await p.locator('#choices button').count(), 12);
  assert.equal(await p.locator('#music iframe').count(), 0);

  assert.equal(await p.textContent('#anya b'), 'Аня думает');
  assert.deepEqual(await p.locator('.ad-slot').evaluate(el=>[el.offsetWidth,el.offsetHeight]),[88,31]);
  assert.equal(await p.locator('#metricsChoice').evaluate(el=>el.hidden),false);
  if (!portable) {
    await p.waitForSelector('#wx-next time');
    assert.equal(await p.textContent('#wx-temp'), '-10°C');
    await p.waitForSelector('#opusMeter:not([hidden])');
    assert(await p.isVisible('#opusThanks'));
    const digits=await p.innerText('#opusMeter span');
    await click('#opusMeter');
    assert.notEqual(await p.innerText('#opusMeter span'),digits);
  }
  await click('#opusSend');
  await p.waitForFunction(()=>window.copied==='https://marcella.solutions/magnum-opus');
  await p.evaluate(()=>{navigator.clipboard.writeText=async()=>{throw Error('denied')}});
  await click('#opusSend');
  assert.equal(await p.inputValue('#opusLink'),'https://marcella.solutions/magnum-opus');
  assert(await p.isVisible('#opusLink'));
  if (width === 1440 && process.argv.includes('--preview'))
    await p.screenshot({ path: path.join(root, 'reports/preview.jpg'), quality: 88 });
  if (width === 320) {
    assert(await p.isDisabled('#ai'));
    await click('#pause');
  }
  await click('#hit');
  assert(await p.isVisible('#pop'));
  await click('#closeOrder');
  await click('#treat');
  await click('#chat');
  if (process.env.DEBUG_TEST) console.log(errors,await p.evaluate(()=>[document.body.className, document.querySelector('#chat').outerHTML.slice(0,160), !!document.querySelector('#call'),document.visibilityState]));
  await p.waitForSelector('#call');
  await click('#pause');
  assert.equal(await p.locator('#call').count(), 0);
  await click('#pause');
  await click('#ai');
  await click('#ai');
  await click('#ai');
  await p.waitForSelector('#lens');
  await click('#swag');
  await p.waitForSelector('#music iframe');
  assert.match(await p.getAttribute('#music iframe','src'),/1224360934/);
  await click('#swag');
  assert.equal(await p.locator('#music iframe,#dance').count(),0);
  await click('#swag');
  await p.waitForSelector('#music iframe');
  await p.evaluate(()=>window.dispatchEvent(new Event('pagehide')));
  assert.equal(await p.locator('#music iframe,#dance').count(),0);
  await click('#swag');
  await p.waitForSelector('#music iframe');
  await click('#pause');
  assert.equal(await p.locator('#music iframe,#dance').count(), 0);
  await click('#pause');
  for (let i = 0; i < 10; i++) await click('#cost');
  assert.match(await p.innerText('#status'), /Долг 30 000/);
  await click('#best');
  if (ios) {
    const unsolicited = [];
    const record = d => unsolicited.push(d);
    p.on('download', record);
    await click('#save');
    await p.locator('#pngDialog[open] #pngImage').waitFor();
    assert(await p.locator('#pngImage').evaluate(img=>img.src===document.getElementById('pngLink').href));
    p.off('download',record);
    assert.equal(unsolicited.length,0);
  }
  const [download] = await Promise.all([p.waitForEvent('download'), click(ios ? '#pngLink' : '#save')]);
  const png = fs.readFileSync(await download.path());
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1080, 1350]);
  assert.equal(download.suggestedFilename(),'tishina.png');
  if (!ios) await click('#viewPNG');
  const image=p.locator('#pngImage');
  await image.evaluate(el=>el.decode());
  assert.deepEqual(await image.evaluate(el=>[el.naturalWidth,el.naturalHeight]),[1080,1350]);
  await click('#pngDialog button');
  const album = p.locator('#album');
  const expectCard = async second => {
    await p.waitForFunction(right => {
      const el = document.getElementById('album');
      const end = el.scrollWidth - el.clientWidth;
      return end > 0 && Math.abs(el.scrollLeft - (right ? end : 0)) <= 2 &&
        document.body.classList.contains('playing') === right &&
        document.querySelector('main').inert === right &&
        document.getElementById('game').inert !== right;
    }, second);
  };
  await expectCard(false);
  if (!mobile) {
    await album.focus();
    await p.keyboard.press('ArrowRight');
    await expectCard(true);
    await p.keyboard.press('ArrowLeft');
    await expectCard(false);
    await album.evaluate(el => el.scrollIntoView({block:'start'}));
    const box = await album.boundingBox();
    const x = box.x + box.width / 2, y = box.y + 250;
    const drag = async (dx, dy) => {
      await p.mouse.move(x, y);
      await p.mouse.down();
      await p.mouse.move(x + dx, y + dy, {steps: 4});
      await p.mouse.up();
    };
    await drag(-15, 70);
    await expectCard(false);
    await drag(-160, 0);
    await expectCard(true);
    await drag(160, 0);
    await expectCard(false);
    await p.mouse.move(x, y);
    await p.mouse.wheel(box.width, 0);
    await expectCard(true);
    await p.mouse.wheel(-box.width, 0);
    await expectCard(false);
  }
  {
    await p.locator('#album').evaluate((el) => (el.scrollLeft = el.scrollWidth));
    await expectCard(true);
    await click('#offend');
    await p.waitForSelector('#randomMeme:visible');
    await p.locator('#randomMeme').evaluate(el=>el.decode());
    assert(await p.locator('#randomMeme').evaluate(el=>el.naturalWidth>0));
    await click('#again');
    await p.locator('#choices button').nth(7).click();
    assert(await p.isVisible('#coupon'));
    await click('#back');
    await expectCard(false);
  }
  assert.deepEqual(errors, []);
  await p.close();
  console.log('PASS', width, portable ? 'portable' : 'static');
}
(async () => {
  const type = process.argv.includes('--webkit') ? webkit : chromium;
  const b = await type.launch(
    type === webkit ? {} : { args: ['--mute-audio'], channel: process.env.CHROME_CHANNEL || undefined },
  );
  try {
    for (const w of [1440, 390, 320]) await check(b, w);
    await check(b, 390, true);
  } finally {
    await b.close();
  }
})().catch((err) => {
  console.error(err.stack.slice(0, 1000));
  process.exitCode = 1;
});
