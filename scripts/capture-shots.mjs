#!/usr/bin/env node
/**
 * capture-shots.mjs — 生成小腹宝 PeriPal 10 张 1280×860 2x 高清真实渲染截图墙
 * 输出目录：docs/shots/v0.1/*.png
 */
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { existsSync, mkdirSync } from 'node:fs'
import { dirname, extname, join, normalize, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const PORT = Number(process.env.PORT || 8142)
const OUT_DIR = join(ROOT, 'docs', 'shots', 'v0.1')
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.json': 'application/json',
}

const server = createServer(async (req, rsp) => {
  const path = decodeURIComponent((req.url || '/').split('?')[0])
  if (path === '/favicon.ico') { rsp.writeHead(204).end(); return }
  const file = join(ROOT, normalize(path).replace(/^([/\\])+/, ''))
  try {
    const b = await readFile(file)
    rsp.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream' }).end(b)
  } catch { rsp.writeHead(404).end() }
})

const chrome = [
  process.env.CHROME_PATH,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
].filter(Boolean).find(existsSync)

let puppeteer
try {
  puppeteer = createRequire('/Users/qinxiaoqiang/.workbuddy/binaries/node/workspace/')('puppeteer-core')
} catch {
  puppeteer = createRequire(import.meta.url)('puppeteer-core')
}

await new Promise((r) => server.listen(PORT, '127.0.0.1', r))
const browser = await puppeteer.launch({ executablePath: chrome, headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage'] })
const page = await browser.newPage()
await page.setViewport({ width: 1280, height: 860, deviceScaleFactor: 2 })
const base = `http://127.0.0.1:${PORT}/prototypes/v0.1/index.html`
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
mkdirSync(OUT_DIR, { recursive: true })
const shot = async (name) => {
  await page.screenshot({ path: join(OUT_DIR, name) })
  console.log('saved docs/shots/v0.1/' + name)
}

const go = async (pid, pg, sub) => {
  await page.evaluate((id, p, s) => {
    const app = window.PERITONEAL_APP
    if (id) app.state.profileId = id
    app.state.page = p
    if (s) app.state.sub[p] = s
    app.render()
  }, pid, pg, sub)
  await sleep(250)
}

try {
  await page.goto(base, { waitUntil: 'networkidle0' })
  await sleep(300)

  // 1. 档案 A 看板（陈志远 上皮样腹膜间皮瘤 · 待行 CRS+HIPEC）
  await shot('01-dashboard-profile-a.png')

  // 2. 档案 B 病情一图秀（林素梅 CRS+HIPEC 术后随访多指标归一化曲线 + 泳道 + 离散节点）
  await page.evaluate(() => {
    const app = window.PERITONEAL_APP
    app.state.profileId = 'p_b'
    app.state.sel = ['CA125', 'SMRP', 'ABD_CIRC', 'BLOATING_DISTRESS']
    app.state.toggles = { treatment: true }
    app.state.page = 'timeline'
    app.state.sub.timeline = 'chart'
    app.render()
  })
  await sleep(400)
  await shot('02-onechart-profile-b.png')

  // 3. 检查与指标 4 组 8 项 3D 翻转卡
  await go('p_b', 'metrics', 'cards')
  await page.evaluate(() => document.querySelector('[data-action="flip-card"]')?.click())
  await sleep(350)
  await shot('03-metrics-flip-cards.png')

  // 4. 治疗历程 CRS+HIPEC 手术与 CC 评分 + 录入弹窗
  await go('p_b', 'treatment', 'surgery')
  await shot('04-treatment-crs-hipec.png')

  // 5. 治疗历程录入弹窗（CRS+HIPEC 温度/时长/药物）
  await go('p_b', 'treatment', 'systemic')
  await page.evaluate(() => document.querySelector('[data-action="add-treatment"]')?.click())
  await sleep(250)
  await shot('05-treatment-dialog.png')
  await page.evaluate(() => document.querySelector('[data-action="dialog-close"]')?.click())

  // 6. 腹水穿刺与引流专护日志
  await go('p_a', 'care', 'ascites')
  await shot('06-care-ascites.png')

  // 7. 临床试验三要素 + 35 号评分方块
  await go('p_a', 'trials', 'match')
  await shot('07-trials-match.png')

  // 8. 私密记录强隔离区
  await go('p_a', 'visits', 'feelings')
  await shot('08-visits-private.png')

  // 9. 疾病概要整页视图（36 号规范）
  await page.evaluate(() => document.querySelector('[data-primer-open]')?.click())
  await sleep(350)
  await shot('09-disease-primer.png')
  await page.keyboard.press('Escape')
  await sleep(200)

  // 10. 390px 窄屏响应式无溢出
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 })
  await go('p_a', 'dashboard', 'overview')
  await shot('10-mobile-390px.png')
} finally {
  await browser.close()
  server.close()
}
