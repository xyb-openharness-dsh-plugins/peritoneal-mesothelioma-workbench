import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { Workbench } from '../dsh/workbench.js'
import { parseLocalText, resolveMineruToken, saveMineruToken } from '../dsh/mineru.js'

test('mineru：本机文本抽取腹膜间皮瘤 8 项指标并完成入库与重复冲突分流', () => {
  const txt = '2026-11-23\nCA125: 45.2 U/mL\nSMRP: 1.85 nmol/L\n白蛋白: 39.5 g/L\neGFR: 80 mL/min'
  const parsed = parseLocalText(txt)
  assert.equal(parsed.length, 4)

  const dir = mkdtempSync(join(tmpdir(), 'peritoneal-mineru-'))
  try {
    const wb = new Workbench({ root: dir })
    wb.open()
    const imp = wb.mineruImport({ profileKey: 'p_a', files: [{ name: 'lab.txt', size: 120 }] })
    assert.equal(imp.accepted.length, 1)

    const ext = wb.mineruExtractLocal({ batchRowId: imp.batchRowId, name: 'lab.txt', text: txt })
    assert.equal(ext.candidates.length, 4)

    const ids = ext.candidates.map((c) => c.candidateId)
    const ver = wb.mineruVerify({ profileKey: 'p_a', acceptIds: ids })
    assert.equal(ver.accepted.length, 4)

    const imp2 = wb.mineruImport({ profileKey: 'p_a', files: [{ name: 'lab2.txt', size: 120 }] })
    const ext2 = wb.mineruExtractLocal({ batchRowId: imp2.batchRowId, name: 'lab2.txt', text: txt })
    const ver2 = wb.mineruVerify({ profileKey: 'p_a', acceptIds: ext2.candidates.map((c) => c.candidateId) })
    assert.equal(ver2.conflicts.length, 4)
    wb.close()
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('mineru：Token 文件优先于环境变量', () => {
  const dir = mkdtempSync(join(tmpdir(), 'peritoneal-tok-'))
  const tf = join(dir, 'mineru-token')
  try {
    saveMineruToken('file-secret-1234', { tokenFile: tf })
    const res = resolveMineruToken({ tokenFile: tf, env: { MINERU_TOKEN: 'env-secret-9999' } })
    assert.equal(res.source, 'file')
    assert.equal(res.token, 'file-secret-1234')
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})
