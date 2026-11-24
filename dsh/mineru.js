/**
 * MinerU 六部件（18 号 v2 · 腹膜间皮瘤小腹宝 PeriPal 版）：
 * 导入 → 队列 → 解析 → 候选（in_use=0）→ 人工核对入库 → 重复冲突分流。
 * Token 解析严格遵守「密钥文件先于环境变量」优先级；不落数据库、不进日志。
 */
import { readFileSync as readFileSyncFn, writeFileSync as writeFileSyncFn, mkdirSync, chmodSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { readZip } from '../lib/zip.js'

export const MINERU_TOKEN_URL = 'https://mineru.net/apiManage/token'
export const SECRETS_FILE = '.secrets/mineru-token'

export function defaultTokenFile() {
  return join(homedir(), '.peritoneal-mesothelioma-workbench', 'mineru-token')
}

export function resolveToken({ readFileFn, env, tokenFile } = {}) {
  return resolveMineruToken({ readFileFn, env, tokenFile })
}

export function resolveMineruToken({ readFileFn, env, tokenFile } = {}) {
  const read = readFileFn || ((p) => { try { return readFileSyncFn(p, 'utf8') } catch { return null } })
  const secretFile = tokenFile || defaultTokenFile()
  const fromFile = read(secretFile)
  if (fromFile && typeof fromFile === 'string' && fromFile.trim()) return { source: 'file', token: fromFile.trim() }
  const fromEnv = env?.MINERU_TOKEN ?? process.env.MINERU_TOKEN
  if (fromEnv && String(fromEnv).trim()) return { source: 'env', token: String(fromEnv).trim() }
  return null
}

export function saveMineruToken(token, { writeFileFn, tokenFile } = {}) {
  const t = String(token || '').trim()
  if (!t) return { saved: false, reason: 'empty-token' }
  if (t.length > 4096) return { saved: false, reason: 'token-too-long' }
  const file = tokenFile || defaultTokenFile()
  const write = writeFileFn || ((p, s) => {
    mkdirSync(join(file, '..'), { recursive: true })
    writeFileSyncFn(p, s, 'utf8')
    try { chmodSync(p, 0o600) } catch { /* 权限收紧失败不阻塞 */ }
    return true
  })
  write(file, t)
  return { saved: true, path: file }
}

export function importFiles(files, { maxBytes = 50 * 1024 * 1024 } = {}) {
  const supported = ['.txt', '.md', '.csv', '.pdf', '.png', '.jpg', '.jpeg', '.webp', '.docx', '.xlsx']
  const accepted = []
  const rejected = []
  for (const f of files || []) {
    const name = String(f?.name || '')
    const ext = name.slice(name.lastIndexOf('.')).toLowerCase()
    if (!supported.includes(ext)) rejected.push({ name, reason: 'unsupported-type' })
    else if ((f?.size ?? 0) > maxBytes) rejected.push({ name, reason: 'too-large' })
    else accepted.push({ name, ext, size: f?.size ?? null, localOnly: ['.txt', '.md', '.csv'].includes(ext) })
  }
  return { batchId: 'batch-' + Date.now().toString(36), accepted, rejected }
}

export function enqueue(batch) {
  const jobs = (batch?.accepted || []).map((f, i) => ({
    jobId: `${batch.batchId}-${i}`,
    file: f.name,
    channel: f.localOnly ? 'local' : 'mineru-cloud',
    status: f.localOnly ? 'ready' : 'queued',
  }))
  return { batchId: batch?.batchId ?? null, jobs }
}

export function parseJob(job, { token } = {}) {
  if (job.channel === 'mineru-cloud' && !token) {
    return { ...job, status: 'needsSetup', reason: 'MINERU_TOKEN 未配置（设置页填 Token 后启用云解析）', tokenUrl: MINERU_TOKEN_URL }
  }
  return { ...job, status: job.status === 'ready' || token ? 'parsing' : job.status }
}

const NUM = /^[<>≥≤]?\s*\d+(?:\.\d+)?$/

export const METRIC_DICT = [
  { code: 'CA125', names: ['糖类抗原125', '糖类抗原 125', 'CA-125', 'CA125'] },
  { code: 'SMRP', names: ['可溶性间皮素相关肽', '间皮素相关肽', 'SMRP', 'Mesothelin'] },
  { code: 'ABD_CIRC', names: ['脐周腹围', '腹围', 'ABD_CIRC'] },
  { code: 'WEIGHT', names: ['空腹体重', '体重', 'WEIGHT'] },
  { code: 'ALB', names: ['血清白蛋白', '白蛋白', 'ALB', 'Alb'] },
  { code: 'HB', names: ['血红蛋白', '血色素', 'HGB', 'Hb', 'HB'] },
  { code: 'EGFR', names: ['估算肾小球滤过率', '肾小球滤过率', 'eGFR', 'EGFR'] },
  { code: 'BLOATING_DISTRESS', names: ['腹胀/腹痛不适自评', '腹胀自评', '腹胀NRS', 'BLOATING_DISTRESS'] },
]

export function parseLocalText(text, { dateHint } = {}) {
  const out = []
  let currentDate = dateHint ?? null
  const lines = String(text || '').split(/\r?\n/)
  for (const raw of lines) {
    const line = raw.trim()
    if (!line) continue
    const dm = line.match(/(\d{4}[-/年]\d{1,2}[-/月]\d{1,2})/)
    if (dm) {
      const parts = dm[1].replace(/年|月|\//g, '-').replace(/日/g, '').split('-')
      currentDate = `${parts[0]}-${parts[1].padStart(2, '0')}-${parts[2].padStart(2, '0')}`
    }
    for (const entry of METRIC_DICT) {
      let matchedLine = false
      for (const name of entry.names) {
        const re = new RegExp('(?:^|\\s|｜|\\|)' + name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*[:：\\s]\\s*([<>≥≤]?\\s*\\d+(?:\\.\\d+)?)\\s*([a-zA-Z/\\u4e00-\\u9fa5%·°²]+)?', 'i')
        const m = line.match(re)
        if (m && NUM.test(m[1])) {
          out.push({
            code: entry.code,
            matchedName: name,
            date: currentDate,
            valueText: m[1].trim(),
            unit: (m[2] || '').trim() || null,
            kind: 'metric',
          })
          matchedLine = true
          break
        }
      }
      if (matchedLine) break
    }
  }
  return out
}

export function extractObservationCandidates(text, dateHint = null) {
  return parseLocalText(text, { dateHint }).map((item, idx) => ({
    candidateId: `cand-${Date.now().toString(36)}-${idx}`,
    targetTable: 'lab_results',
    payload: {
      metricCode: item.code,
      metricName: item.matchedName,
      occurredAt: item.date,
      valueNum: Number(String(item.valueText).replace(/^[<>≥≤]\s*/, '')),
      valueText: item.valueText,
      unitRaw: item.unit,
    },
    confidence: item.date ? 0.9 : 0.72,
    sourceLocator: `line:${idx + 1}`,
  }))
}

export function describeMineruFailure(err) {
  const msg = String(err?.message || err || '')
  if (/NO_TOKEN|Token/i.test(msg)) return { kind: 'NO_TOKEN', hint: '请先在设置页保存 MinerU Token' }
  if (/401|403|unauthorized/i.test(msg)) return { kind: 'AUTH', hint: 'MinerU Token 无效或已过期' }
  return { kind: 'CLOUD_ERR', hint: msg }
}

export async function extractWithMineru(bytes, ext, { token, fetchImpl } = {}) {
  if (!token) throw new Error('NO_TOKEN')
  const f = fetchImpl || globalThis.fetch
  const res = await f('https://mineru.net/api/v4/file-urls/batch', {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
    body: JSON.stringify({ files: [{ name: `upload${ext || '.pdf'}`, is_ocr: true }] }),
  })
  if (!res.ok) throw new Error(`MinerU HTTP ${res.status}`)
  const data = await res.json()
  if (data?.markdown) return { markdown: data.markdown }
  if (bytes && bytes.length > 4 && bytes[0] === 0x50 && bytes[1] === 0x4b) {
    const entries = readZip(bytes)
    const md = entries.find((e) => e.name.endsWith('.md'))
    if (md) return { markdown: md.data.toString('utf8') }
  }
  return { markdown: '' }
}
