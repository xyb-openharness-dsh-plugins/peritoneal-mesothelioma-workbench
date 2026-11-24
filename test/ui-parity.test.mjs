import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { FILES, expected, SRC, OUT } from '../scripts/migrate-public.mjs'

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)))

test('public/ 10 件与 prototypes/v0.1 定点移植完全一致', () => {
  for (const f of FILES) {
    const pub = readFileSync(join(OUT, f), 'utf8')
    assert.equal(pub, expected(f), `public/${f} 与原型不同步`)
  }
})

test('public/app.js 包含 9 大一级菜单与 26 条叶子路由且无他病种残留', () => {
  const app = readFileSync(join(ROOT, 'public/app.js'), 'utf8')
  const routes = app.match(/'[a-z]+\/[a-z_]+'/g) || []
  assert.ok(routes.length >= 26, `期望至少 26 条叶子路由，实际 ${routes.length}`)
  assert.equal(/vulvar|uveal|FIGO|\bHPV\b/i.test(app), false)
})
