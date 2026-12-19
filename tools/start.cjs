'use strict'
const fs = require('node:fs')
const path = require('node:path')
const {execFileSync} = require('node:child_process')
const {run:importMedia} = require('./media.cjs')
const root = path.resolve(__dirname,'..')

async function main() {
  const offline = process.env.OFFLINE === '1'
  if (Number(process.versions.node.split('.')[0]) < 20) throw Error('Для запуска нужен Node.js 20 или новее.')
  if (!fs.existsSync(path.join(root,'node_modules'))) {
    if (offline || !process.env.npm_execpath)
      throw Error('Для первого запуска выполните npm ci --ignore-scripts или запустите npm start с доступом к сети.')
    console.log('Первый запуск. Устанавливаю зависимости из package-lock.json без скриптов пакетов.')
    execFileSync(process.execPath,[process.env.npm_execpath,'ci','--include=dev','--ignore-scripts','--no-fund','--no-audit'],
      {cwd:root,stdio:'inherit'})
  }
  for(const name of ['yopta','acorn']) {
    if (!fs.existsSync(path.join(root,'node_modules',name,'package.json')))
      throw Error('Не хватает зависимости '+name+'. Проверьте установку через npm ci --ignore-scripts.')
  }
  if (!fs.existsSync(path.join(root,'media'))) {
    if (offline) throw Error('Нет папки media/. Подготовьте локальную копию по инструкции в README.')
    console.log('Изображения на месте. Жду ответа от волка с marcella.solutions.')
    try { await importMedia('--site') }
    catch (e) {
      throw Error('Не удалось получить оригиналы. '+e.message+' '+(e.cause?.code||'')+
        '\nПроверьте доступ к сайту или используйте локальную копию по инструкции в README.')
    }
  }
  require('./build.cjs').build()
  require('./serve.cjs').start()
}
main().catch(e=>{console.error(e.message);process.exitCode=1})
