import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { tmpdir } from 'node:os'
import { fileURLToPath } from 'node:url'
import { Workbench } from '../dsh/workbench.js'
import { createHandler, serveStandalone, checkDataDir } from '../dsh/server.js'
import { version, displayVersion, build as buildDate } from '../lib/version.js'

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)))

test('server-http：独立端口提供 bootstrap / trials / records / 静态注入', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'peritoneal-http-'))
  const wb = new Workbench({ root: dir })
  wb.open()
  const handler = createHandler({
    apiBase: '',
    publicDir: join(ROOT, 'public'),
    services: {
      version, displayVersion, buildDate,
      capabilities: ['bootstrap', 'health', 'data-root', 'subjects', 'records', 'trials'],
      bootstrap: () => wb.bootstrap(),
      trialMatch: (kw) => wb.trialMatch(kw),
      dataRoot: () => wb.dataRoot,
      setDataRoot: (d) => wb.setDataRoot(d),
      listSubjects: () => wb.listSubjects(),
      createSubject: (i) => wb.createSubject(i),
      deleteSubject: (k) => wb.deleteSubject(k),
      addRecord: (i) => wb.addRecord(i),
    },
  })
  const server = await serveStandalone({ port: 0, handler })
  try {
    const port = server.address().port
    const base = `http://127.0.0.1:${port}`
    const h = await (await fetch(`${base}/api/health`)).json()
    assert.equal(h.ok, true)

    const b = await (await fetch(`${base}/api/bootstrap`)).json()
    assert.equal(b.profiles.length, 2)

    const tr = await (await fetch(`${base}/api/trials?keyword=HIPEC`)).json()
    assert.equal(tr.available, true)
    assert.ok(tr.records.length > 0)

    const post = await (await fetch(`${base}/api/records`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        kind: 'treatment',
        profileKey: 'p_a',
        payload: { courseKind: 'systemic_chemo', title: '培美曲塞+顺铂', startDate: '2026-11-24' },
      }),
    })).json()
    assert.equal(post.ok, true)

    assert.equal(checkDataDir('/tmp/bad').ok, false)
  } finally {
    server.close()
    wb.close()
    rmSync(dir, { recursive: true, force: true })
  }
})
