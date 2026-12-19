'use strict'
const fs = require('node:fs')
const path = require('node:path')
const { createHash } = require('node:crypto')
const acorn = require('acorn')
require('yopta')

// npm package 2.0.6 exposes the browser-compatible translator on globalThis.
const translate = globalThis.yopta
const root = path.resolve(__dirname, '..')
const modules = ['metrics', 'studio', 'poster', 'coupon', 'music', 'egg', 'weather', 'community', 'links']
const read = file => fs.readFileSync(path.join(root, file), 'utf8')
const hash = data => createHash('sha256').update(data).digest('hex')
const parse = source => acorn.parse(source, { ecmaVersion: 2023 })
function fingerprint(source) {
  return hash(JSON.stringify(parse(source), (key, value) =>
    ['start', 'end', 'raw'].includes(key) ? undefined : value))
}
function compile(name) {
  const source = read('src/' + name + '.yopta')
  if (!source.includes('внатуре')) throw new Error('Expected YoptaScript: ' + name)
  const js = translate(source, 'ys')
  try { parse(js) } catch (e) { throw new Error(name + '.yopta: ' + e.message) }
  if (/<\/script\b/i.test(js)) throw new Error('Closing script tag in ' + name)
  return js
}
function mediaBundle() {
  const hashes = JSON.parse(read('tests/media.json'))
  const media = {}, memes = {}
  for (const [file, digest] of Object.entries(hashes)) {
    if (!/^(?:memes\/[a-f0-9]{40}\.jpg|cards\/[1-6]\.jpg|wolf\.mp3|call\.gif|hamster\.gif|cast\.webp|lipstick\.png)$/.test(file))
      throw new Error('Unexpected resource: ' + file)
    const bytes = fs.readFileSync(path.join(root, 'media', file))
    if (hash(bytes) !== digest) throw new Error('Checksum mismatch: ' + file)
    if (file.startsWith('memes/')) memes[path.basename(file)] = 'data:image/jpeg;base64,' + bytes.toString('base64')
    else media[file] = bytes.toString('base64')
  }
  if (!Object.keys(memes).length) throw new Error('Missing local memes')
  const file='media/visitors/summary.json'
  const visitors=fs.existsSync(path.join(root,file))?JSON.parse(read(file)):null
  return { media, memes, visitors, weather: JSON.parse(read('media/weather/surgut.json')) }
}
function webFiles() {
  const files = {}
  for (const [name, digest] of Object.entries(JSON.parse(read('tests/media.json')))) {
    if (!/^(cards\/[1-6]\.jpg|lipstick\.png|hamster\.gif|call\.gif)$/.test(name)) continue
    const ext = path.extname(name)
    const type = ext === '.jpg' ? 'image/jpeg' : 'image/' + ext.slice(1)
    files[name] = {file:digest.slice(0,20) + ext, type}
  }
  return files
}
function mediaValues(media, portable) {
  const values = {...media}
  for (const [key, {file,type}] of Object.entries(webFiles())) {
    values[key] = portable ? 'data:' + type + ';base64,' + media[key] : '/magnum-opus/media/' + file
  }
  return values
}
function build() {
  const { media, memes, weather, visitors } = mediaBundle()
  const scripts = modules.map(compile)
  // Classic scripts share one global lexical scope. Detect collisions at build time.
  parse(scripts.join('\n;\n'))
  const tags = scripts.map((js, i) => '<script data-module="' + modules[i] + '">\n' + js + '</script>').join('\n')
  const template = read('src/index.html')
  const output = path.join(root, 'dist')
  fs.mkdirSync(path.join(output,'media'), { recursive: true })
  for (const [key, {file}] of Object.entries(webFiles())) {
    fs.writeFileSync(path.join(output,'media',file), Buffer.from(media[key], 'base64'))
  }
  for (const [file, snapshot] of [['index.html', null], ['portable.html', { memes, weather, visitors }]]) {
    const values = mediaValues(media, !!snapshot)
    const html = template
      .replace('<!--:style:-->', () => read('src/style.css'))
      .replace('<!--:scripts:-->', () => tags)
      .replace('<!--:snapshot:-->', () => JSON.stringify(snapshot).replace(/</g, '\\u003c'))
      .replace(/@@([\w./-]+)@@/g, (_, key) => {
        if (!Object.hasOwn(media, key)) throw new Error('Missing media: ' + key)
        return values[key]
      })
    if (/<!--:|@@/.test(html)) throw new Error('Unresolved placeholder')
    fs.writeFileSync(path.join(output, file), html)
    console.log('dist/' + file, Buffer.byteLength(html), 'bytes')
  }
}
if (require.main === module) build()
module.exports = { root, read, hash, compile, fingerprint, modules, mediaBundle, webFiles, mediaValues, build }
