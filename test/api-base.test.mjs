import { test } from 'node:test'
import assert from 'node:assert/strict'
import { normalizeApiBase, validateApiBase, buildApiUrl, guardStartupApiBase, detectForm } from '../lib/api-base.js'

test('api-base：独立形态与宿主形态规范化', () => {
  assert.equal(normalizeApiBase(''), '')
  assert.equal(normalizeApiBase('/'), '')
  assert.equal(normalizeApiBase('api/peritoneal/'), '/api/peritoneal')
  assert.equal(detectForm(''), 'standalone')
  assert.equal(detectForm('/api/peritoneal'), 'hosted')
})

test('api-base：拒绝以 /api 结尾或含完整 URL', () => {
  assert.equal(validateApiBase('/api').ok, false)
  assert.equal(validateApiBase('http://localhost:7841').ok, false)
  assert.equal(validateApiBase('/api/peritoneal').ok, true)
  assert.equal(buildApiUrl('/api/peritoneal', '/api/bootstrap'), '/api/peritoneal/api/bootstrap')
  assert.equal(guardStartupApiBase('/api').ok, false)
})
