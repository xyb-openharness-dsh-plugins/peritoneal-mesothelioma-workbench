import { test } from 'node:test'
import assert from 'node:assert/strict'
import { openStore, closeStore, seedDemoData, bootstrapForExit, readDerivedStatus, addRecord } from '../lib/db.mjs'
import { filterPublicRecords } from '../lib/privacy.mjs'

test('readmodels-privacy：三出口隔离强制排除 is_private=1', () => {
  const db = openStore(':memory:')
  try {
    seedDemoData(db)
    addRecord(db, { kind: 'lab', profileKey: 'p_a', payload: { metricKey: 'CA125', date: '2026-11-24', value: 999 }, private: true })

    for (const exit of ['dashboard', 'export', 'ai']) {
      const boot = bootstrapForExit(db, exit)
      const pA = boot.profiles.find((p) => p.id === 'p_a')
      assert.equal(pA.feelings.length, 0, `${exit} 出口不得出现私密感受`)
      assert.ok(pA.privateCount >= 3, `${exit} 出口应统计私密记录数`)
      assert.equal(pA.labs.some((l) => l.value === 999), false, `${exit} 出口不得出现私密化验`)
    }

    const derived = readDerivedStatus(db, 'p_b', '2026-11-24')
    assert.equal(derived.pciScore, 14)
    assert.equal(derived.ccScore, 'CC-0')
    assert.equal(derived.privateCount, 2)

    assert.equal(filterPublicRecords([{ id: 1, private: true }, { id: 2, is_private: 0 }]).length, 1)
  } finally {
    closeStore(db)
  }
})
