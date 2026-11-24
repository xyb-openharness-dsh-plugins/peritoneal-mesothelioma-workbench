import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, mkdtempSync, rmSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { tmpdir } from 'node:os'
import { fileURLToPath } from 'node:url'
import { runInNewContext } from 'node:vm'
import { Workbench } from '../dsh/workbench.js'

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)))

function loadMatcher() {
  const src = readFileSync(join(ROOT, 'prototypes/v0.1/trial-match.js'), 'utf8')
  const box = { window: {} }
  box.globalThis = box.window
  runInNewContext(src, box)
  return box.window.PeritonealTrialMatch
}

test('PeritonealTrialMatch：腹膜间皮瘤干预性含中国中心试验命中高档「字段都对得上」', () => {
  const M = loadMatcher()
  const trial = {
    title: 'Phase II Study of CRS+HIPEC in Peritoneal Mesothelioma',
    rawStudyType: 'INTERVENTIONAL',
    overallStatus: 'RECRUITING',
    hasChinaSite: true,
    isPeritonealSpecific: true,
  }
  const ev = M.items(trial, { type: 'interventional', region: 'china', pathway: 'all' })
  const sc = M.score(ev)
  assert.equal(sc.pct, 100)
  assert.equal(sc.tier, '字段都对得上')
  assert.equal(sc.unknown, 1)
})

test('PeritonealTrialMatch：非腹膜间皮瘤试验落入「硬性条件不满足」', () => {
  const M = loadMatcher()
  const trial = {
    title: 'Oral Capecitabine in Unresectable Colorectal Cancer',
    rawStudyType: 'INTERVENTIONAL',
    overallStatus: 'COMPLETED',
    hasChinaSite: false,
    isPeritonealSpecific: false,
  }
  const ev = M.items(trial, { type: 'interventional', region: 'all', pathway: 'all' })
  const sc = M.score(ev)
  assert.equal(sc.tier, '硬性条件不满足')
  assert.equal(sc.pct, 0)
})

test('PeritonealTrialMatch：可对照项不足 2 条不出百分数（pct === null）', () => {
  const M = loadMatcher()
  const sc = M.score([
    { state: '✓', hard: true },
    { state: '?', hard: false },
    { state: '?', hard: false },
  ])
  assert.equal(sc.pct, null)
  assert.equal(sc.tier, '需补充信息')
})

test('PeritonealTrialMatch：待确认 "?" 不进入已对照分母', () => {
  const M = loadMatcher()
  const sc = M.score([
    { state: '✓', hard: true },
    { state: '✕', hard: false },
    { state: '?', hard: false },
  ])
  assert.equal(sc.m, 2)
  assert.equal(sc.ok, 1)
  assert.equal(sc.pct, 50)
  assert.equal(sc.tier, '部分对得上')
})

test('PeritonealTrialMatch：健康人群 / 预防性疫苗试验判硬性条件不满足（pct: 0）', () => {
  const M = loadMatcher()
  const vaccine = {
    fullTitle: 'Evaluate Immunogenicity and Safety of Prophylactic Mesothelioma Vaccine in Healthy Volunteers',
    conditions: ['Peritoneal Mesothelioma'],
    studyType: 'INTERVENTIONAL',
    overallStatus: 'RECRUITING',
    hasChinaSite: true,
  }
  const s = M.score(M.items(vaccine, {}))
  assert.equal(s.pct, 0)
  assert.equal(s.tier, '硬性条件不满足')

  const therapeutic = {
    fullTitle: 'Therapeutic Mesothelin Vaccine for Patients With Peritoneal Mesothelioma',
    conditions: ['Peritoneal Mesothelioma'],
    studyType: 'INTERVENTIONAL',
    overallStatus: 'RECRUITING',
    hasChinaSite: true,
  }
  const s2 = M.score(M.items(therapeutic, {}))
  assert.notEqual(s2.tier, '硬性条件不满足')
})

test('Workbench.trialMatch 真实读取 91 条腹膜间皮瘤 SQLite 快照并支持检索与未核实声明', () => {
  const dir = mkdtempSync(join(tmpdir(), 'peritoneal-trials-'))
  try {
    const wb = new Workbench({ root: dir })
    wb.open()
    const all = wb.trialMatch('')
    assert.equal(all.available, true)
    assert.equal(all.total, 91)
    assert.ok(all.records.length > 0)
    assert.match(all.honestyNote, /未核实/)

    const hipec = wb.trialMatch('HIPEC')
    assert.equal(hipec.available, true)
    assert.ok(hipec.records.length > 0)
    wb.close()
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})
