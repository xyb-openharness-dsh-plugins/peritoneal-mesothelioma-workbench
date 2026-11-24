import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { openStore, closeStore, seedDemoData, createSubject, deleteSubject, addRecord, readSubject, saveHospital } from '../lib/db.mjs'

test('db-crud：播种 A/B 双档案 + 4 组 8 项指标，新建/删除本地档案与 CRS+HIPEC 治疗落库', () => {
  const dir = mkdtempSync(join(tmpdir(), 'peritoneal-db-'))
  const db = openStore(join(dir, 'test.sqlite'))
  try {
    const seeded = seedDemoData(db)
    assert.equal(seeded.profiles, 2)

    const created = createSubject(db, { name: '测试患者', meta: '上皮样 · 随访' })
    assert.ok(created.profileKey.startsWith('local-'))

    const tr = addRecord(db, {
      kind: 'treatment',
      profileKey: created.profileKey,
      payload: {
        courseKind: 'crs_hipec',
        title: 'CRS+HIPEC 术后记录',
        startDate: '2026-11-24',
        hipecTempC: 41.5,
        hipecDurationMin: 90,
        hipecDrugs: '顺铂 + 多柔比星',
        regimenText: '顺铂 75mg/m2 + 多柔比星 15mg/m2',
        org: '示例医院',
      },
    })
    assert.equal(tr.ok, true)

    const lab = addRecord(db, {
      kind: 'lab',
      profileKey: created.profileKey,
      payload: { metricKey: 'CA125', date: '2026-11-24', value: 42.5, unit: 'U/mL' },
    })
    assert.equal(lab.ok, true)

    const hosp = saveHospital(db, { profileKey: created.profileKey, name: '示例肿瘤医院', dept: '腹膜外科' })
    assert.equal(hosp.ok, true)

    const prRow = db.prepare('SELECT * FROM subjects WHERE profile_key = ?').get(created.profileKey)
    const subj = readSubject(db, prRow)
    assert.equal(subj.treatments.length, 1)
    assert.equal(subj.treatments[0].hipecTempC, 41.5)
    assert.equal(subj.treatments[0].hipecDurationMin, 90)
    assert.equal(subj.labs.length, 1)
    assert.equal(subj.hospitals.length, 1)

    const delDemo = deleteSubject(db, 'p_a')
    assert.equal(delDemo.deleted, null)

    const delLocal = deleteSubject(db, created.profileKey)
    assert.equal(delLocal.deleted, created.profileKey)
  } finally {
    closeStore(db)
    rmSync(dir, { recursive: true, force: true })
  }
})
