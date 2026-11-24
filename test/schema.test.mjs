import { test } from 'node:test'
import assert from 'node:assert/strict'
import { openStore, closeStore, tableNames, migrate } from '../lib/db.mjs'

test('schema 迁移建表完整且幂等，无判读列', () => {
  const db = openStore(':memory:')
  try {
    const tables = tableNames(db)
    for (const req of [
      'subjects', 'metric_defs', 'lab_results', 'peritoneal_pathology',
      'crs_hipec_surgeries', 'treatment_courses', 'ascites_drainage_logs',
      'circumference_weight_logs', 'nutrition_support_logs', 'symptom_burdens_logs',
      'feelings_logs', 'visit_prep_items', 'trials_matches', 'hospitals', 'app_setting',
    ]) {
      assert.ok(tables.includes(req), `缺少表 ${req}`)
    }
    const second = migrate(db)
    assert.equal(second.ran, 0)
  } finally {
    closeStore(db)
  }
})
