#!/usr/bin/env node
/**
 * public/ 定点移植（小腹宝 PeriPal 版）：从 prototypes/v0.1 复制并做白名单定点替换。
 * 用法：
 *   node scripts/migrate-public.mjs
 *   node scripts/migrate-public.mjs --check
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)))
export const SRC = join(ROOT, 'prototypes/v0.1')
export const OUT = join(ROOT, 'public')
const CHECK = process.argv.includes('--check')
export const FILES = [
  'index.html',
  'app.js',
  'style.css',
  'demo-data.js',
  'primer-data.js',
  'primer.js',
  'primer.css',
  'page-view.js',
  'page-view.css',
  'trial-match.js',
]

const TITLE_OLD = '<title>小腹宝 PeriPal · 腹膜间皮瘤工作台（交互原型 v0.1）</title>'
const TITLE_NEW = '<title>小腹宝 PeriPal · 腹膜间皮瘤工作台</title>\n  <meta name="robots" content="noindex,nofollow">'
const BAR_OLD = '    <span>交互原型 v0.1 · 全部为模拟资料 · 虚构合成示例（0 患者访谈 · 0 临床审核）</span>\n    <span>仅本页演示 · 未接入 DSH/AI</span>'
const BAR_NEW = '    <span>开发版 · 本机 SQLite 持久化 · 虚构合成示例直到导入真实资料（0 患者访谈 · 0 临床审核）</span>\n    <span>版本 <b>__VERSION_DISPLAY__</b></span>'
const CHIP_OLD = '<span class="ver-chip" id="ver-chip">v0.1.0</span>'
const CHIP_NEW = '<span class="ver-chip" id="ver-chip">__VERSION_DISPLAY__</span>'
const FOOT_OLD = '<b id="app-version">v0.1.0</b><em id="app-build">2026-11-24</em>'
const FOOT_NEW = '<b id="app-version">__VERSION_DISPLAY__</b><em id="app-build">__BUILD_DATE__</em>'
const APPINFO_OLD = "var APP_INFO = { version: 'v0.1.0', build: '2026-11-24' }"
const APPINFO_NEW = "var APP_INFO = { version: '__VERSION_DISPLAY__', build: '__BUILD_DATE__' }"

const BOOT_BLOCK = `

/* ── 开发版/宿主态数据源（scripts/migrate-public.mjs 注入点；原型无此块）── */
;(function () {
  var apiBase = "__API_BASE__"
  if (location.protocol === 'file:') return
  if (window.parent !== window) {
    var dieIds = ['agent-pane', 'agent-splitter', 'agent-toggle']
    for (var i = 0; i < dieIds.length; i++) {
      var dead = document.getElementById(dieIds[i])
      if (dead && dead.parentNode) dead.parentNode.removeChild(dead)
    }
  }
  window.PERITONEAL_API_BASE = apiBase
  fetch(apiBase + '/api/bootstrap').then(function (r) {
    if (!r.ok) throw new Error('HTTP ' + r.status)
    return r.json()
  }).then(function (b) {
    if (!b || !Array.isArray(b.profiles) || !b.profiles.length || b.TODAY == null) throw new Error('bootstrap 形状不符')
    window.DEMO_DATA.TODAY = b.TODAY
    window.DEMO_DATA.profiles = b.profiles
    if (Array.isArray(b.METRIC_DEFS) && b.METRIC_DEFS.length) window.DEMO_DATA.METRIC_DEFS = b.METRIC_DEFS
    var app = window.PERITONEAL_APP
    if (app && app.render) {
      app.state.profileId = b.profiles[0].id
      app.render()
    }
  }).catch(function (e) {
    console.warn('[peripal] bootstrap 不可用，继续使用演示数据：', String((e && e.message) || e))
  })
  fetch(apiBase + '/api/trials').then(function (r) {
    return r.ok ? r.json() : null
  }).then(function (t) {
    if (t && Array.isArray(t.records) && t.records.length && window.PERITONEAL_APP) {
      window.PERITONEAL_APP.state.trialRecords = t.records
      if (t.total) window.PERITONEAL_APP.state.trialSnapshotTotal = t.total
      if (window.PERITONEAL_APP.state.page === 'trials') window.PERITONEAL_APP.render()
    }
  }).catch(function () {})
})()
`

function sub(text, pattern, replacement, label) {
  const before = text
  const out = text.replace(pattern, () => replacement)
  if (out === before) {
    throw new Error(`migrate-public: 替换点未命中（${label}）——请对齐原型常量，不许静默 no-op`)
  }
  return out
}

export function expected(file) {
  let text = readFileSync(join(SRC, file), 'utf8')
  if (file === 'index.html') {
    text = sub(text, TITLE_OLD, TITLE_NEW, 'index.html title')
    text = sub(text, BAR_OLD, BAR_NEW, 'index.html prototype-bar')
    text = sub(text, CHIP_OLD, CHIP_NEW, 'index.html ver-chip')
    text = sub(text, FOOT_OLD, FOOT_NEW, 'index.html footer')
  } else if (file === 'app.js') {
    text = sub(text, APPINFO_OLD, APPINFO_NEW, 'app.js APP_INFO')
    text = text + BOOT_BLOCK
  }
  return text
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  mkdirSync(OUT, { recursive: true })
  if (CHECK) {
    const diffs = []
    for (const f of FILES) {
      let cur = ''
      try { cur = readFileSync(join(OUT, f), 'utf8') } catch { diffs.push(f + ' (缺失)'); continue }
      if (cur !== expected(f)) diffs.push(f)
    }
    if (diffs.length) { console.error('✗ public/ 与 prototypes/v0.1 不同步：' + diffs.join(', ')); process.exit(1) }
    console.log(`✓ public/ ${FILES.length} 件与 prototypes/v0.1 定点移植同步`)
    process.exit(0)
  }
  for (const f of FILES) {
    writeFileSync(join(OUT, f), expected(f), 'utf8')
  }
  console.log(`✓ 已生成 public/ ${FILES.length} 件（来自 prototypes/v0.1）`)
}
