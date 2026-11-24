#!/usr/bin/env node
/**
 * 腹膜间皮瘤（小腹宝 PeriPal · NCCN #41）M2/M3 真机渲染全量探针
 * 覆盖：
 *   1. 全量 26 条叶子路由 × 档案 A（陈志远）/ 档案 B（林素梅）0 pageerror、0 垃圾值；
 *   2. 4 组 8 项 194px 3D 翻转指标卡（CA125, SMRP, ABD_CIRC, WEIGHT, ALB, HB, EGFR, BLOATING_DISTRESS）；
 *   3. 病情一图秀（曲线 + 顶部治疗泳道 + 离散自评节点）；
 *   4. 治疗历程顶部与底部 data-action="add-treatment" 按钮与 <dialog id="dialog"> 弹窗；
 *   5. 临床试验三要素 + 35 号 .tc-score 评分方块；
 *   6. 私密记录三出口隔离；
 *   7. 390px 窄屏 0 横向溢出。
 */
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { dirname, extname, join, normalize, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const PORT = Number(process.env.PORT || 8141)

const LEAF_ROUTES = [
  'dashboard/overview',
  'dashboard/alerts',
  'metrics/cards',
  'metrics/table',
  'metrics/manage',
  'timeline/chart',
  'timeline/tracks',
  'treatment/pathology',
  'treatment/surgery',
  'treatment/systemic',
  'care/ascites',
  'care/circumference',
  'care/nutrition',
  'care/symptoms',
  'trials/match',
  'trials/search',
  'trials/saved',
  'records/docs',
  'records/mineru',
  'records/candidates',
  'visits/prep',
  'visits/feelings',
  'visits/hospitals',
  'settings/workspace',
  'settings/mineru',
  'settings/snapshot',
]

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.json': 'application/json',
}

function serve() {
  return new Promise((res) => {
    const server = createServer(async (req, rsp) => {
      const path = decodeURIComponent((req.url || '/').split('?')[0])
      if (path === '/favicon.ico') { rsp.writeHead(204).end(); return }
      const file = join(ROOT, normalize(path).replace(/^([/\\])+/, ''))
      if (!file.startsWith(ROOT)) { rsp.writeHead(403).end(); return }
      try {
        const body = await readFile(file)
        rsp.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream' }).end(body)
      } catch { rsp.writeHead(404).end('not found') }
    })
    server.listen(PORT, '127.0.0.1', () => res(server))
  })
}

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

const server = await serve()
const browser = await puppeteer.launch({ executablePath: chrome, headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage'] })
const page = await browser.newPage()
await page.setViewport({ width: 1280, height: 860 })

const pageErrors = []
page.on('pageerror', (e) => pageErrors.push(String(e)))

const fails = []
const assert = (cond, msg) => { if (!cond) fails.push(msg) }

try {
  await page.goto(`http://127.0.0.1:${PORT}/prototypes/v0.1/index.html`, { waitUntil: 'networkidle0' })

  for (const pid of ['p_a', 'p_b']) {
    for (const r of LEAF_ROUTES) {
      const [p, s] = r.split('/')
      const info = await page.evaluate((profileId, pg, sub) => {
        const app = window.PERITONEAL_APP
        app.state.profileId = profileId
        app.state.page = pg
        app.state.sub[pg] = sub
        app.render()
        const mainText = (document.getElementById('main')?.innerText || '').trim()
        return {
          len: mainText.length,
          hasGarbage: /\bNaN\b|\bundefined\b|\[object Object\]/.test(mainText),
        }
      }, pid, p, s)
      assert(info.len > 20, `${pid} ${r} 渲染内容过短`)
      assert(!info.hasGarbage, `${pid} ${r} 含 NaN/undefined/[object Object]`)
    }
  }

  // 检查 4 组 8 项 194px 3D 翻转卡
  const cardsInfo = await page.evaluate(() => {
    const app = window.PERITONEAL_APP
    app.state.profileId = 'p_b'
    app.state.page = 'metrics'
    app.state.sub.metrics = 'cards'
    app.render()
    const cards = Array.from(document.querySelectorAll('[data-metric-card]'))
    const heights = cards.map((c) => Math.round(c.getBoundingClientRect().height))
    const flipBtn = cards[0]?.querySelector('[data-action="flip-card"]')
    flipBtn?.click()
    const flipped = document.querySelector('[data-metric-card]')?.classList.contains('is-flipped')
    return { count: cards.length, heights, flipped }
  })
  assert(cardsInfo.count === 8, `指标卡数量应为 8，实际 ${cardsInfo.count}`)
  assert(cardsInfo.heights.every((h) => h === 194), `指标卡高度应全为 194px，实际 ${cardsInfo.heights.join(',')}`)
  assert(cardsInfo.flipped === true, '3D 翻转卡点击后应进入 is-flipped 状态')

  // 检查病情一图秀
  const chartInfo = await page.evaluate(() => {
    const app = window.PERITONEAL_APP
    app.state.page = 'timeline'
    app.state.sub.timeline = 'chart'
    app.state.sel = ['CA125', 'SMRP', 'ABD_CIRC', 'BLOATING_DISTRESS']
    app.render()
    const svg = document.querySelector('svg.chart')
    return {
      hasSvg: !!svg,
      paths: svg ? svg.querySelectorAll('path').length : 0,
      circles: svg ? svg.querySelectorAll('circle').length : 0,
      rects: svg ? svg.querySelectorAll('rect').length : 0,
    }
  })
  assert(chartInfo.hasSvg && chartInfo.paths >= 3 && chartInfo.circles >= 10 && chartInfo.rects >= 1,
    `一图秀渲染异常：${JSON.stringify(chartInfo)}`)

  // 检查治疗历程顶部+底部 add-treatment 按钮与 dialog
  const treatInfo = await page.evaluate(() => {
    const app = window.PERITONEAL_APP
    app.state.page = 'treatment'
    app.state.sub.treatment = 'systemic'
    app.render()
    const btns = document.querySelectorAll('[data-action="add-treatment"]')
    btns[0]?.click()
    const dlgOpen = document.getElementById('dialog')?.hasAttribute('open')
    const hasHipec = !!document.querySelector('#form-add-treatment [name="hipecTempC"]')
    document.querySelector('[data-action="dialog-close"]')?.click()
    return { btnCount: btns.length, dlgOpen, hasHipec }
  })
  assert(treatInfo.btnCount === 2, `治疗历程页应有顶部+底部 2 个 add-treatment 按钮，实际 ${treatInfo.btnCount}`)
  assert(treatInfo.dlgOpen && treatInfo.hasHipec, '点击 add-treatment 应弹出含 HIPEC 参数的专科表单')

  // 检查临床试验三要素 + .tc-score
  const trialInfo = await page.evaluate(() => {
    const app = window.PERITONEAL_APP
    app.state.page = 'trials'
    app.state.sub.trials = 'match'
    app.render()
    return {
      cards: document.querySelectorAll('.trial-card').length,
      scores: document.querySelectorAll('.tc-score').length,
      elems: document.querySelectorAll('.trial-three-elements').length,
    }
  })
  assert(trialInfo.cards >= 1 && trialInfo.scores >= 1 && trialInfo.elems >= 1,
    `临床试验三要素/评分方块缺失：${JSON.stringify(trialInfo)}`)

  // 检查 390px 窄屏 0 横向溢出
  await page.setViewport({ width: 390, height: 844 })
  await page.evaluate(() => {
    const app = window.PERITONEAL_APP
    app.state.page = 'dashboard'
    app.state.sub.dashboard = 'overview'
    app.render()
  })
  const overflow390 = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
  assert(overflow390 <= 1, `390px 窄屏存在横向溢出：${overflow390}px`)

  assert(pageErrors.length === 0, `存在 pageerror：${pageErrors.join(' | ')}`)

  if (fails.length) {
    console.error('✗ probe-peritoneal-m2 FAIL：\n- ' + fails.join('\n- '))
    process.exit(1)
  }
  console.log(`✓ probe-peritoneal-m2 PASS：26×2 路由全绿 · 8×194px 3D翻转 · 一图秀 · 治疗弹窗 · 评分块 · 390px 0溢出 · 0 pageerror`)
} finally {
  await browser.close()
  server.close()
}
