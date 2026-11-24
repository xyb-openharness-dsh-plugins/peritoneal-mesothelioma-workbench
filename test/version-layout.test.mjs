import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { PANEL, AGENT_PANE, assertPanelConfig } from '../lib/layout.js'
import { version, displayVersion } from '../lib/version.js'

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)))

test('version.js 与 VERSION 文件同源', () => {
  const v = readFileSync(join(ROOT, 'VERSION'), 'utf8').trim()
  assert.equal(version, v)
  assert.ok(displayVersion.includes(v))
})

test('assertPanelConfig 校验 0.65 / 0.35 互补并拒绝越界配置', () => {
  assert.equal(assertPanelConfig(PANEL), true)
  assert.equal(PANEL.businessWidth + AGENT_PANE.default, 1)
  assert.throws(() => assertPanelConfig({ businessSide: 'left', businessWidth: 0.9 }))
})

test('lib/client.js 正确注入 __PANEL_LAYOUT__、__AGENT_PANE__ 与 __VERSION__ 且含模块 id', () => {
  const clientJs = readFileSync(join(ROOT, 'lib/client.js'), 'utf8')
  assert.ok(clientJs.includes('"@xyb-community/peritoneal-mesothelioma-workbench"'))
  assert.ok(clientJs.includes('"businessWidth":0.65'))
  assert.ok(clientJs.includes('"default":0.35'))
  assert.ok(!clientJs.includes('h(conversation)'))
})
