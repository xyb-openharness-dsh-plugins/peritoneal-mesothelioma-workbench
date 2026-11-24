/* 小腹宝 PeriPal · 腹膜间皮瘤（Peritoneal Mesothelioma · NCCN #41）交互工作台
 * 一图秀采用全期独立归一化平滑曲线、顶部独立治疗泳道与 194px 3D 翻转指标卡；
 * 分类/主观自评（腹胀/腹痛不适自评 BLOATING_DISTRESS）在一图秀仅画离散节点不连线；
 * 私密记录（is_private=1）通过 filterPublicRecords 在看板摘要、导出、AI 上下文三出口代码级隔离。
 */
;(function (global) {
  'use strict'

  var APP_INFO = { version: '__VERSION_DISPLAY__', build: '__BUILD_DATE__' }

  var PAGES = [
    ['dashboard', '看板', ['overview', 'alerts']],
    ['metrics', '检查与指标', ['cards', 'table', 'manage']],
    ['timeline', '病情一图秀', ['chart', 'tracks']],
    ['treatment', '治疗历程', ['pathology', 'surgery', 'systemic']],
    ['care', '腹水与营养专护', ['ascites', 'circumference', 'nutrition', 'symptoms']],
    ['trials', '临床试验', ['match', 'search', 'saved']],
    ['records', '资料与化验', ['docs', 'mineru', 'candidates']],
    ['visits', '复诊与私密', ['prep', 'feelings', 'hospitals']],
    ['settings', '全局设置', ['workspace', 'mineru', 'snapshot']]
  ]

  var SUB_LABELS = {
    overview: '总览与状态卡',
    alerts: '最近变化与门诊三件事',
    cards: '4 组 8 项翻转卡',
    table: '完整化验明细表',
    manage: '录入与指标管理',
    chart: '多指标一图秀',
    tracks: '分类自评与护理轨',
    pathology: '病理分型与 BAP1/PCI',
    surgery: 'CRS+HIPEC 手术与 CC 评分',
    systemic: '全身治疗与行动计划',
    ascites: '腹水穿刺与引流日志',
    circumference: '腹围与体重对称监测',
    nutrition: '营养支持与白蛋白管理',
    symptoms: '腹胀疼痛与体能自评',
    match: '档案匹配与三档分层',
    search: '全库快照检索',
    saved: '已收藏试验',
    docs: '资料库与报告原文',
    mineru: 'MinerU 文档解析',
    candidates: '待核对候选队列',
    prep: '复诊问题与导出',
    feelings: '私密记录区',
    hospitals: '就诊医院信息',
    workspace: '本机安全资料目录',
    snapshot: '临床试验快照状态'
  }

  /* 全量叶子路由清单（26 条，供 scripts/check-probe-coverage.mjs 校验） */
  var ROUTES = [
    'dashboard/overview',
    'dashboard/alerts',
    'metrics/cards',
    'metrics/table',
    'metrics/manage',
    'timeline/chart',
    'timeline/tracks',
    'treatment/pathology',
    'treatment/surgery',
    'treatment/systemic',
    'care/ascites',
    'care/circumference',
    'care/nutrition',
    'care/symptoms',
    'trials/match',
    'trials/search',
    'trials/saved',
    'records/docs',
    'records/mineru',
    'records/candidates',
    'visits/prep',
    'visits/feelings',
    'visits/hospitals',
    'settings/workspace',
    'settings/mineru',
    'settings/snapshot'
  ]

  var $ = function (s, root) { return (root || document).querySelector(s) }
  var $$ = function (s, root) { return Array.prototype.slice.call((root || document).querySelectorAll(s)) }

  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
    })
  }

  function fmtNum(v, dec) {
    if (v == null || !isFinite(Number(v))) return '—'
    var n = Number(v)
    return dec === 0 ? String(Math.round(n)) : n.toFixed(dec == null ? 1 : dec)
  }

  function dayDiff(fromIso, toIso) {
    if (!fromIso || !toIso) return null
    var a = Date.parse(fromIso + 'T00:00:00')
    var b = Date.parse(toIso + 'T00:00:00')
    if (!isFinite(a) || !isFinite(b)) return null
    return Math.round((b - a) / 86400000)
  }

  /* 三出口私密隔离唯一过滤函数（看板摘要 / 复诊导出 / AI 上下文共用） */
  function filterPublicRecords(rows) {
    return (rows || []).filter(function (row) {
      return !row.private && !row.is_private
    })
  }

  function countPrivateRecords(prof) {
    if (!prof) return 0
    var buckets = [
      prof.feelings, prof.labs, prof.ascitesLogs, prof.circumferenceLogs,
      prof.nutritionLogs, prof.symptomLogs, prof.visitPrep, prof.reports, prof.docs
    ]
    var n = 0
    buckets.forEach(function (list) {
      (list || []).forEach(function (item) {
        if (item && (item.private || item.is_private)) n++
      })
    })
    return n
  }

  var HOME_EXACT_RE = /^(\/Users\/[^/]+|\/home\/[^/]+|\/root|[A-Za-z]:\\Users\\[^\\]+)$/i
  var FORBIDDEN_DIR_RE = /((Desktop|桌面)$|(Downloads?|下载(夹)?)$|^(\/tmp|\/private\/tmp|\/var\/folders\/|\/private\/var\/folders\/))/i
  function isForbiddenDir(dir) {
    var clean = String(dir || '').trim()
    if (!clean) return true
    return HOME_EXACT_RE.test(clean) || FORBIDDEN_DIR_RE.test(clean)
  }

  var state = {
    profileId: '',
    page: 'dashboard',
    sub: {},
    theme: 'healing-paper',
    largeFont: false,
    range: 'all',
    zoom: 100,
    sel: ['CA125', 'SMRP', 'ABD_CIRC'],
    toggles: { treatment: true, keypoints: true, changes: false },
    pin: null,
    flipped: {},
    trialPrefs: { type: 'all', region: 'all', pathway: 'all', kw: '' },
    trialRecords: null,
    trialSnapshotTotal: 91,
    dataDir: '',
    mineruConsent: false,
    mineruTokenStatus: { configured: false, masked: null, source: null },
    candidates: [],
    agentOpen: false,
    agentDraft: ''
  }

  var toastTimer = null
  function toast(msg) {
    var el = $('#toast')
    if (!el) return
    el.textContent = msg
    el.classList.add('visible')
    clearTimeout(toastTimer)
    toastTimer = setTimeout(function () { el.classList.remove('visible') }, 2800)
  }

  function getData() {
    return global.DEMO_DATA || { TODAY: '2026-11-24', METRIC_GROUPS: [], METRIC_DEFS: [], TRIAL_SNAPSHOT_META: {}, TRIAL_SAMPLES: [], profiles: [] }
  }

  function currentProfile() {
    var list = getData().profiles || []
    var found = list.find(function (p) { return p.id === state.profileId })
    return found || list[0] || null
  }

  function metricDef(key) {
    return (getData().METRIC_DEFS || []).find(function (m) { return m.key === key }) || null
  }

  function metricPoints(prof, metricKey) {
    if (!prof) return []
    return (prof.labs || [])
      .filter(function (l) { return l.metricKey === metricKey && l.value != null })
      .slice()
      .sort(function (a, b) { return String(a.date || '').localeCompare(String(b.date || '')) })
  }

  function ctcaeRefBadge(key, val, refLow) {
    if (val == null || !isFinite(Number(val))) return null
    var v = Number(val)
    if (key === 'HB') {
      if (v < 80) return { text: '对照 CTCAE v5.0 G3 (<80)', cls: 'rose' }
      if (v < 100) return { text: '对照 CTCAE v5.0 G2 (<100–80)', cls: 'yellow' }
      if (v < (refLow || 115)) return { text: '对照 CTCAE v5.0 G1 (<LLN–100)', cls: 'yellow' }
      return { text: '在常规参考范围内', cls: 'green' }
    }
    if (key === 'ALB') {
      if (v < 20) return { text: '对照 CTCAE v5.0 G3 (<20)', cls: 'rose' }
      if (v < 30) return { text: '对照 CTCAE v5.0 G2 (<30–20)', cls: 'yellow' }
      if (v < (refLow || 35)) return { text: '对照 CTCAE v5.0 G1 (<35–30)', cls: 'yellow' }
      return { text: '在常规参考范围内', cls: 'green' }
    }
    if (key === 'EGFR') {
      if (v < 45) return { text: 'eGFR <45 · 铂类/HIPEC 需重点评估', cls: 'rose' }
      if (v < 60) return { text: 'eGFR 45–59 · 需与主诊核对肾功', cls: 'yellow' }
      return { text: 'eGFR ≥60 · 肾功能底线参考内', cls: 'green' }
    }
    if (key === 'BLOATING_DISTRESS') {
      if (v >= 7) return { text: 'NRS ≥7 · 重度腹胀不适', cls: 'rose' }
      if (v >= 4) return { text: 'NRS 4–6 · 中度腹胀不适', cls: 'yellow' }
      return { text: 'NRS 0–3 · 轻度或无不适', cls: 'green' }
    }
    return null
  }

  /* ---------------- 整页视图 PageView（满足 probe-page-view.mjs 13/13） ---------------- */
  var pv = null
  function initPageView() {
    if (pv || typeof global.createPageView !== 'function') return
    pv = global.createPageView({ crumbRoot: '小腹宝主页' })

    pv.define({
      key: 'pathology',
      title: '病理报告',
      crumb: '病理报告',
      render: function (body, api, params) {
        var prof = currentProfile()
        var reps = filterPublicRecords(prof ? prof.reports : [])
        var rep = (params && params.reportId && reps.find(function (r) { return r.id === params.reportId })) || reps[0]
        if (!rep) {
          body.innerHTML = '<div class="empty"><h3>暂无已登记报告</h3><p>可在资料与化验页导入或手工登记报告。</p></div>'
          return
        }
        body.innerHTML =
          '<div class="card">' +
          '<div class="card-head"><div><span class="eyebrow">结构化摘要（非诊断结论）</span><h3>' + esc(rep.title) + '</h3>' +
          '<p>' + esc(rep.reportedOn || '日期未填') + ' · ' + esc(rep.kind || '医疗报告') + ' · ' + esc(rep.sourceState || '原件已登记') + '</p></div>' +
          '<span class="pill green">已核对原文</span></div>' +
          '<p style="margin:10px 0 14px">' + esc(rep.keyFinding || '已登记报告摘要') + '</p>' +
          '<div class="actions"><button type="button" class="pv-btn primary" data-pv-raw="' + esc(rep.id) + '">查看报告原文 ↗</button></div>' +
          '<p class="small-note">按 32 号整页视图规范：点击上方按钮进入第三层原文页；按 Esc 或浏览器返回键逐层回退，不丢主页面滚动位置。</p>' +
          '</div>'
        var rawBtn = body.querySelector('[data-pv-raw]')
        if (rawBtn) {
          rawBtn.addEventListener('click', function () {
            api.open('report-raw', { reportId: rep.id })
          })
        }
      }
    })

    pv.define({
      key: 'report-raw',
      title: '报告原文',
      crumb: '报告原文',
      render: function (body, api, params) {
        var prof = currentProfile()
        var reps = filterPublicRecords(prof ? prof.reports : [])
        var rep = (params && params.reportId && reps.find(function (r) { return r.id === params.reportId })) || reps[0]
        body.innerHTML =
          '<div class="card">' +
          '<div class="card-head"><div><span class="eyebrow">原文照录（只读）</span><h3>' + esc(rep ? rep.title : '报告原文') + '</h3>' +
          '<p>' + esc(rep && rep.reportedOn ? rep.reportedOn : '日期未填') + '</p></div></div>' +
          '<pre style="white-space:pre-wrap;font-family:inherit;line-height:1.8;background:var(--accent-soft);padding:14px;border-radius:10px;border:1px solid var(--line)">' +
          esc((rep && (rep.fullText || rep.keyFinding)) || '暂无原文摘录。') +
          '</pre>' +
          '<div class="actions"><button type="button" class="pv-btn" data-pv-back>返回上一层</button></div>' +
          '</div>'
        var backBtn = body.querySelector('[data-pv-back]')
        if (backBtn) backBtn.addEventListener('click', function () { api.back() })
      }
    })

    pv.define({
      key: 'chart',
      title: '病情一图秀（整页）',
      crumb: '一图秀',
      render: function (body) {
        var prof = currentProfile()
        body.innerHTML =
          '<div class="card"><div class="card-head"><div><span class="eyebrow">多指标一图秀整页视图</span><h3>' +
          esc(prof ? prof.name : '') + ' · 病情趋势</h3></div></div>' +
          '<p class="small-note">此整页视图用于集中查看 CA125、SMRP、腹围与体重趋势；按 Esc 或点右上角关闭返回主页。</p></div>'
      }
    })

    pv.define({
      key: 'labs',
      title: '化验记录',
      crumb: '化验记录',
      render: function (body) {
        var prof = currentProfile()
        var rows = filterPublicRecords(prof ? prof.labs : []).slice(0, 12)
        body.innerHTML =
          '<div class="card"><div class="card-head"><div><span class="eyebrow">化验与监测明细（整页）</span><h3>' +
          esc(prof ? prof.name : '') + ' · 近期化验记录</h3></div></div>' +
          '<div class="table-wrap"><table class="data-table"><thead><tr><th>日期</th><th>指标</th><th>数值</th><th>单位</th></tr></thead><tbody>' +
          rows.map(function (l) {
            return '<tr><td>' + esc(l.date || '—') + '</td><td>' + esc(l.metricKey) + '</td><td><b>' + esc(l.value) + '</b></td><td>' + esc(l.unit || '') + '</td></tr>'
          }).join('') +
          '</tbody></table></div></div>'
      }
    })
    pv.openFromHash()
  }

  function apiBaseUrl() {
    return typeof global.PERITONEAL_API_BASE === 'string' ? global.PERITONEAL_API_BASE : ''
  }

  function sendToHostAgent(prompt) {
    var msg = String(prompt || '').trim()
    if (!msg) return
    if (global.parent && global.parent !== global) {
      global.parent.postMessage({ type: 'peritoneal:agent-draft', prompt: msg }, global.location.origin)
      toast('已将公开摘要填入右侧 AI 对话草稿（未自动发送，私密记录已隔离）')
      return
    }
    var inp = $('#agent-input')
    state.agentOpen = true
    state.agentDraft = msg
    syncAgentPane()
    if (inp) inp.value = msg
    toast('已填入演示草稿框（仅填不发，私密记录未带入）')
  }

  /* ---------------- 导航与公共头 ---------------- */
  function activeSub(pageId) {
    var pair = PAGES.find(function (p) { return p[0] === pageId }) || PAGES[0]
    var cur = state.sub[pageId]
    return cur && pair[2].indexOf(cur) >= 0 ? cur : pair[2][0]
  }

  function renderNav() {
    var nav = $('#nav')
    if (!nav) return
    nav.innerHTML = PAGES.map(function (p) {
      var id = p[0], label = p[1]
      var isCur = state.page === id
      return '<button type="button" data-page="' + id + '"' + (isCur ? ' aria-current="page"' : '') + '>' +
        '<span>' + esc(label) + '</span>' +
        '<span class="nav-count">' + p[2].length + '</span></button>'
    }).join('')
  }

  function renderSubnav(pageId) {
    var pair = PAGES.find(function (p) { return p[0] === pageId }) || PAGES[0]
    var cur = activeSub(pageId)
    return '<div class="subnav" role="tablist">' +
      pair[2].map(function (s) {
        return '<button type="button" role="tab" data-sub="' + s + '" aria-selected="' + (cur === s ? 'true' : 'false') + '">' +
          esc(SUB_LABELS[s] || s) + '</button>'
      }).join('') +
      '</div>'
  }

  function syncChrome() {
    var prof = currentProfile()
    if (prof) {
      var av = $('#profile-avatar')
      var nm = $('#profile-name')
      var tg = $('#profile-meta-tag')
      if (av) av.textContent = (prof.name || '档').slice(0, 1)
      if (nm) nm.textContent = prof.name || '未命名档案'
      if (tg) tg.textContent = prof.tag || '个人腹膜间皮瘤档案'
    }
    var pair = PAGES.find(function (p) { return p[0] === state.page }) || PAGES[0]
    var bc = $('#breadcrumb')
    if (bc) bc.textContent = pair[1] + ' / ' + (SUB_LABELS[activeSub(state.page)] || '')
    var ds = $('#ready-store')
    if (ds) ds.innerHTML = state.dataDir ? '资料目录 <b>已连接</b>' : '资料目录 <b>未选择</b>'
    var ft = $('#font-toggle')
    if (ft) ft.setAttribute('aria-pressed', state.largeFont ? 'true' : 'false')
    document.documentElement.dataset.theme = state.theme
    document.body.classList.toggle('large-font', !!state.largeFont)
  }

  function syncAgentPane() {
    var pane = $('#agent-pane')
    var split = $('#agent-splitter')
    var btn = $('#agent-toggle')
    if (!pane) return
    if (state.agentOpen) {
      pane.removeAttribute('hidden')
      if (split) split.removeAttribute('hidden')
      if (btn) btn.setAttribute('aria-expanded', 'true')
    } else {
      pane.setAttribute('hidden', '')
      if (split) split.setAttribute('hidden', '')
      if (btn) btn.setAttribute('aria-expanded', 'false')
    }
  }

  /* ---------------- 1. 看板（dashboard） ---------------- */
  function renderDashboard(prof, sub) {
    var today = getData().TODAY || '2026-11-24'
    var publicLabs = filterPublicRecords(prof.labs)
    var latestOf = function (k) {
      return publicLabs.filter(function (l) { return l.metricKey === k && l.value != null })
        .sort(function (a, b) { return String(a.date || '').localeCompare(String(b.date || '')) }).pop()
    }
    var ca = latestOf('CA125')
    var sm = latestOf('SMRP')
    var ac = latestOf('ABD_CIRC')
    var eg = latestOf('EGFR')
    var surg = (prof.surgery && prof.surgery[0]) || null
    var anchorDays = dayDiff(prof.anchorDate, today)
    var privCount = countPrivateRecords(prof)
    var openQs = filterPublicRecords(prof.visitPrep).filter(function (v) { return !v.answered })

    if (sub === 'alerts') {
      return renderSubnav('dashboard') +
        '<section class="card">' +
        '<div class="card-head"><div><span class="eyebrow">客观变化提示（不作诊断）</span><h3>最近变化与门诊待确认三件事</h3>' +
        '<p>对照各自基线与常规参考区间列出变化；私密记录（' + privCount + ' 条）已自动隔离不进入此处。</p></div>' +
        '<button type="button" class="primary" data-action="ask-agent-summary">整理公开摘要给 AI 草稿</button></div>' +
        '<div class="grid-2">' +
        '<div class="kpi-box"><div class="kpi-label">肿瘤标志物最新</div><div class="kpi-val">' +
        (ca ? fmtNum(ca.value, 1) + ' U/mL' : '—') + '</div><div class="small-note">CA125' + (sm ? ' · SMRP ' + fmtNum(sm.value, 2) + ' nmol/L' : '') + '</div></div>' +
        '<div class="kpi-box"><div class="kpi-label">腹围与肾功底线</div><div class="kpi-val">' +
        (ac ? fmtNum(ac.value, 1) + ' cm' : '—') + '</div><div class="small-note">脐周腹围' + (eg ? ' · eGFR ' + fmtNum(eg.value, 0) + ' mL/min' : '') + '</div></div>' +
        '</div>' +
        '<div style="margin-top:14px"><h4>复诊待问清单（公开）</h4>' +
        (openQs.length ? '<ul class="clean-list">' + openQs.slice(0, 3).map(function (q) {
          return '<li>' + esc(q.content) + ' <span class="badge">' + esc(q.sourceRef || '待问') + '</span></li>'
        }).join('') + '</ul>' : '<p class="small-note">暂无待问条目，可在复诊准备页补充。</p>') +
        '</div></section>'
    }

    return renderSubnav('dashboard') +
      '<section class="card">' +
      '<div class="card-head"><div><span class="eyebrow">本机公开档案总览 · 解读归医生</span><h3>' + esc(prof.name) + '（' + esc(prof.tag || '腹膜间皮瘤') + '）</h3>' +
      '<p>' + esc(prof.headline || '尚未填写主线摘要') + '</p></div>' +
      '<div class="actions"><button type="button" data-action="open-pv-pathology" data-open="pathology">查看报告整页 ↗</button>' +
      '<button type="button" data-action="open-pv-chart" data-open="chart">一图秀整页 ↗</button>' +
      '<button type="button" data-action="open-pv-labs" data-open="labs">化验记录整页 ↗</button>' +
      '<button type="button" class="primary" data-action="ask-agent-summary">带入 AI 对话草稿</button></div></div>' +
      '<div class="grid-4">' +
      '<div class="kpi-box"><div class="kpi-label">' + esc(prof.anchorLabel || '关键节点') + '</div><div class="kpi-val">' + (anchorDays != null ? ('第 ' + anchorDays + ' 天') : '待登记') + '</div><div class="small-note">' + esc(prof.anchorDate || '日期未填') + '</div></div>' +
      '<div class="kpi-box"><div class="kpi-label">CRS+HIPEC 评分</div><div class="kpi-val">' + (surg ? ('PCI ' + (surg.pciScore != null ? surg.pciScore : '—') + ' · ' + esc(surg.ccScore || '—')) : '待行手术') + '</div><div class="small-note">' + esc(prof.pathology && prof.pathology.histologyLabel ? prof.pathology.histologyLabel : '病理待补充') + '</div></div>' +
      '<div class="kpi-box"><div class="kpi-label">最新 CA125 / SMRP</div><div class="kpi-val">' + (ca ? fmtNum(ca.value, 1) : '—') + '</div><div class="small-note">U/mL' + (sm ? ' · SMRP ' + fmtNum(sm.value, 2) + ' nmol/L' : '') + '</div></div>' +
      '<div class="kpi-box"><div class="kpi-label">私密三出口隔离</div><div class="kpi-val">' + privCount + ' 条已隔离</div><div class="small-note">看板/导出/AI 均不可见</div></div>' +
      '</div>' +
      (prof.actionPlan ? '<div class="callout" style="margin-top:14px"><b>医生行动计划（原话照录）：</b>' + esc(prof.actionPlan) + '</div>' : '') +
      '</section>'
  }

  /* ---------------- 2. 检查与指标（metrics：4 组 8 项 194px 定高 3D 翻转卡） ---------------- */
  function sparkSvg(pts, color, discrete) {
    if (!pts.length) return '<svg viewBox="0 0 220 46" class="spark"><text x="110" y="26" text-anchor="middle" fill="#8fa2a8" font-size="11">暂无趋势点</text></svg>'
    var vals = pts.map(function (p) { return Number(p.value) })
    var min = Math.min.apply(null, vals)
    var max = Math.max.apply(null, vals)
    var span = max - min || 1
    var coords = pts.map(function (p, i) {
      var x = pts.length === 1 ? 110 : (14 + (192 * i) / (pts.length - 1))
      var y = 38 - ((Number(p.value) - min) / span) * 28
      return [x, y]
    })
    var pathD = ''
    if (!discrete && coords.length > 1) {
      pathD = 'M' + coords.map(function (c) { return c[0].toFixed(1) + ',' + c[1].toFixed(1) }).join(' L')
    }
    var dots = coords.map(function (c) {
      return '<circle cx="' + c[0].toFixed(1) + '" cy="' + c[1].toFixed(1) + '" r="3.4" fill="' + esc(color) + '" stroke="#fff" stroke-width="1.2"/>'
    }).join('')
    return '<svg viewBox="0 0 220 46" class="spark" aria-hidden="true">' +
      (pathD ? '<path d="' + pathD + '" fill="none" stroke="' + esc(color) + '" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>' : '') +
      dots + '</svg>'
  }

  function renderFlipCard(prof, m) {
    var pts = metricPoints(prof, m.key)
    var latest = pts[pts.length - 1] || null
    var prev = pts.length > 1 ? pts[pts.length - 2] : null
    var flipped = !!state.flipped[m.key]
    var badge = latest ? ctcaeRefBadge(m.key, latest.value, latest.refLow) : null
    var diffText = '首条记录'
    if (latest && prev) {
      var d = Number(latest.value) - Number(prev.value)
      if (m.changeMode === 'pct' && Number(prev.value) !== 0) {
        var pct = (d / Number(prev.value)) * 100
        diffText = (pct >= 0 ? '+' : '') + pct.toFixed(1) + '% 较上次'
      } else {
        diffText = (d >= 0 ? '+' : '') + fmtNum(d, m.decimals) + ' ' + m.unit + ' 较上次'
      }
    }
    var isDiscrete = m.chartMode === 'discrete_node'
    return '<div class="flip-card' + (flipped ? ' is-flipped' : '') + '" data-metric-card="' + esc(m.key) + '" style="height:194px">' +
      '<div class="flip-inner">' +
      '<div class="flip-face flip-front">' +
      '<div class="fc-head"><span class="fc-title">' + esc(m.title) + '</span>' +
      '<button type="button" class="fc-flip-btn" data-action="flip-card" data-key="' + esc(m.key) + '" aria-label="翻转查看指标说明">说明 ↻</button></div>' +
      '<div class="fc-val"><b>' + (latest ? fmtNum(latest.value, m.decimals) : '—') + '</b><span>' + esc(m.unit) + '</span></div>' +
      '<div class="fc-meta"><span>' + esc(latest && latest.date ? latest.date : '暂无日期') + '</span><span>' + esc(diffText) + '</span></div>' +
      sparkSvg(pts, m.color, isDiscrete) +
      (badge ? '<div class="fc-badge ' + esc(badge.cls) + '">' + esc(badge.text) + '</div>' : '<div class="fc-badge neutral">' + (isDiscrete ? '离散节点（不连线）' : '连续数值曲线') + '</div>') +
      '</div>' +
      '<div class="flip-face flip-back">' +
      '<div class="fc-head"><span class="fc-title">' + esc(m.shortTitle) + ' · 口径说明</span>' +
      '<button type="button" class="fc-flip-btn" data-action="flip-card" data-key="' + esc(m.key) + '" aria-label="返回正面">返回 ↺</button></div>' +
      '<p class="fc-note">' + esc(m.refNote || '暂无补充说明') + '</p>' +
      '<div class="fc-actions"><button type="button" data-action="add-lab-for" data-key="' + esc(m.key) + '">＋ 补录一条</button></div>' +
      '</div></div></div>'
  }

  function renderMetrics(prof, sub) {
    var groups = getData().METRIC_GROUPS || []
    var defs = getData().METRIC_DEFS || []
    var publicLabs = filterPublicRecords(prof.labs).slice().sort(function (a, b) {
      return String(b.date || '').localeCompare(String(a.date || ''))
    })

    if (sub === 'table') {
      return renderSubnav('metrics') +
        '<section class="card">' +
        '<div class="card-head"><div><span class="eyebrow">完整流水（仅公开记录）</span><h3>4 组 8 项化验与监测明细</h3></div>' +
        '<button type="button" class="primary" data-action="add-lab">＋ 录入新化验</button></div>' +
        '<div class="table-wrap"><table class="data-table"><thead><tr><th>日期</th><th>指标</th><th>数值</th><th>单位</th><th>分期/阶段标签</th><th>方法/来源</th></tr></thead><tbody>' +
        (publicLabs.length ? publicLabs.map(function (l) {
          var def = metricDef(l.metricKey)
          return '<tr><td>' + esc(l.date || '—') + '</td><td>' + esc(def ? def.title : l.metricKey) + '</td><td><b>' + fmtNum(l.value, def ? def.decimals : 1) + '</b></td><td>' + esc(l.unit || (def ? def.unit : '')) + '</td><td>' + esc(l.carePhase || '—') + '</td><td>' + esc((l.method || '') + (l.org ? ' · ' + l.org : '')) + '</td></tr>'
        }).join('') : '<tr><td colspan="6">暂无化验记录</td></tr>') +
        '</tbody></table></div></section>'
    }

    if (sub === 'manage') {
      return renderSubnav('metrics') +
        '<section class="card">' +
        '<div class="card-head"><div><span class="eyebrow">指标目录（固定 4 组 8 项）</span><h3>录入与指标口径管理</h3></div>' +
        '<button type="button" class="primary" data-action="add-lab">＋ 录入新化验/监测值</button></div>' +
        '<div class="table-wrap"><table class="data-table"><thead><tr><th>分组</th><th>指标代码</th><th>名称</th><th>单位</th><th>一图秀模式</th><th>参考说明</th></tr></thead><tbody>' +
        defs.map(function (m) {
          return '<tr><td>' + esc(m.catTitle) + '</td><td><code>' + esc(m.key) + '</code></td><td>' + esc(m.title) + '</td><td>' + esc(m.unit) + '</td><td>' + (m.chartMode === 'discrete_node' ? '离散节点（不连线）' : '归一化平滑曲线') + '</td><td>' + esc(m.refNote) + '</td></tr>'
        }).join('') +
        '</tbody></table></div></section>'
    }

    return renderSubnav('metrics') +
      groups.map(function (g) {
        var list = defs.filter(function (m) { return m.category === g.key })
        return '<section class="metric-group"><div class="mg-head"><h3>' + esc(g.title) + '</h3><span>' + list.length + ' 项 · 194px 3D 翻转卡</span></div>' +
          '<div class="cards-grid">' + list.map(function (m) { return renderFlipCard(prof, m) }).join('') + '</div></section>'
      }).join('')
  }

  /* ---------------- 3. 病情一图秀（timeline） ---------------- */
  function buildSplinePath(pts) {
    if (!pts.length) return ''
    if (pts.length === 1) return 'M' + pts[0].x.toFixed(1) + ',' + pts[0].y.toFixed(1)
    var d = 'M' + pts[0].x.toFixed(1) + ',' + pts[0].y.toFixed(1)
    for (var i = 0; i < pts.length - 1; i++) {
      var p0 = pts[i], p1 = pts[i + 1]
      var cx = ((p0.x + p1.x) / 2).toFixed(1)
      d += ' C' + cx + ',' + p0.y.toFixed(1) + ' ' + cx + ',' + p1.y.toFixed(1) + ' ' + p1.x.toFixed(1) + ',' + p1.y.toFixed(1)
    }
    return d
  }

  function renderTimeline(prof, sub) {
    var defs = getData().METRIC_DEFS || []
    if (sub === 'tracks') {
      var discPts = metricPoints(prof, 'BLOATING_DISTRESS')
      return renderSubnav('timeline') +
        '<section class="card">' +
        '<div class="card-head"><div><span class="eyebrow">离散节点轨 · 严禁连线</span><h3>分类自评与症状护理轨（腹胀/腹痛 NRS）</h3>' +
        '<p>主观 0–10 NRS 自评仅绘制独立离散节点，不作曲线插值连线。</p></div></div>' +
        '<div class="table-wrap"><table class="data-table"><thead><tr><th>日期</th><th>指标</th><th>评分 (0–10)</th><th>记录方式</th></tr></thead><tbody>' +
        (discPts.length ? discPts.map(function (p) {
          return '<tr><td>' + esc(p.date) + '</td><td>腹胀/腹痛不适自评</td><td><b>' + fmtNum(p.value, 0) + ' 分</b></td><td>' + esc(p.method || 'NRS 自评') + '</td></tr>'
        }).join('') : '<tr><td colspan="4">暂无离散自评节点</td></tr>') +
        '</tbody></table></div></section>'
    }

    var allDates = []
    ;(prof.labs || []).forEach(function (l) { if (l.date) allDates.push(l.date) })
    ;(prof.treatments || []).forEach(function (t) { if (t.startDate) allDates.push(t.startDate); if (t.endDate) allDates.push(t.endDate) })
    allDates.sort()
    var minD = allDates[0] || '2026-10-01'
    var maxD = allDates[allDates.length - 1] || getData().TODAY || '2026-11-24'
    var t0 = Date.parse(minD + 'T00:00:00')
    var t1 = Date.parse(maxD + 'T00:00:00')
    var tSpan = Math.max(86400000, t1 - t0)
    var W = 760, H = 260, padL = 46, padR = 24, padT = 56, padB = 34
    var xOf = function (iso) {
      var t = Date.parse((iso || minD) + 'T00:00:00')
      return padL + ((t - t0) / tSpan) * (W - padL - padR)
    }

    var lanesSvg = ''
    if (state.toggles.treatment) {
      lanesSvg = (prof.treatments || []).map(function (tr, idx) {
        var x1 = xOf(tr.startDate)
        var x2 = tr.endDate ? Math.max(x1 + 16, xOf(tr.endDate)) : Math.min(W - padR, x1 + 48)
        var y = 12 + (idx % 2) * 18
        var fill = tr.courseKind === 'crs_hipec' ? '#0e7490' : tr.courseKind === 'systemic_chemo' ? '#7c3aed' : '#d97706'
        return '<rect x="' + x1.toFixed(1) + '" y="' + y + '" width="' + (x2 - x1).toFixed(1) + '" height="14" rx="7" fill="' + fill + '" opacity="0.85"/>' +
          '<text x="' + (x1 + 6).toFixed(1) + '" y="' + (y + 10.5) + '" fill="#fff" font-size="9.5">' + esc(tr.title.slice(0, 18)) + '</text>'
      }).join('')
    }

    var curvesSvg = state.sel.map(function (k) {
      var def = metricDef(k)
      if (!def) return ''
      var pts = metricPoints(prof, k)
      if (!pts.length) return ''
      var vals = pts.map(function (p) { return Number(p.value) })
      var vmin = Math.min.apply(null, vals)
      var vmax = Math.max.apply(null, vals)
      var vspan = vmax - vmin || 1
      var coords = pts.map(function (p) {
        return {
          x: xOf(p.date),
          y: (H - padB) - ((Number(p.value) - vmin) / vspan) * (H - padT - padB),
          val: p.value,
          date: p.date
        }
      })
      var isDisc = def.chartMode === 'discrete_node'
      var path = isDisc ? '' : '<path d="' + buildSplinePath(coords) + '" fill="none" stroke="' + esc(def.color) + '" stroke-width="2.4" stroke-linecap="round"/>'
      var dots = coords.map(function (c) {
        return '<circle cx="' + c.x.toFixed(1) + '" cy="' + c.y.toFixed(1) + '" r="4.2" fill="' + esc(def.color) + '" stroke="#fff" stroke-width="1.5"><title>' +
          esc(def.shortTitle + ' · ' + c.date + ' · ' + c.val + ' ' + def.unit) + '</title></circle>'
      }).join('')
      var lastC = coords[coords.length - 1]
      var endLbl = lastC ? '<text x="' + (lastC.x + 7).toFixed(1) + '" y="' + (lastC.y + 3.5).toFixed(1) + '" font-size="10.5" font-weight="600" fill="' + esc(def.color) + '">' + esc(fmtNum(lastC.val, def.decimals)) + '</text>' : ''
      return path + dots + endLbl
    }).join('')
    var legendHtml = '<div class="chart-legend">' + state.sel.map(function (key) {
      var m = defs.find(function (d) { return d.key === key }); if (!m) return ''
      var pts = metricPoints(prof, key); if (!pts.length) return ''
      var vs = pts.map(function (p) { return Number(p.value) })
      var last = pts[pts.length - 1]
      return '<span><i style="background:' + esc(m.color) + '"></i><b>' + esc(m.shortTitle) + ' ' + esc(fmtNum(last.value, m.decimals)) + ' ' + esc(m.unit) + '</b><em>全期 ' + esc(fmtNum(Math.min.apply(null, vs), m.decimals)) + '–' + esc(fmtNum(Math.max.apply(null, vs), m.decimals)) + '（' + pts.length + '点）</em></span>'
    }).join('') + '</div>'

    return renderSubnav('timeline') +
      '<div class="timeline-shell">' +
      '<aside class="timeline-rail">' +
      '<h4>选择一图秀指标（独立归一化）</h4>' +
      '<div class="metric-picks">' +
      defs.map(function (m) {
        var on = state.sel.indexOf(m.key) >= 0
        return '<label class="pick-item"><input type="checkbox" data-action="toggle-metric" value="' + esc(m.key) + '"' + (on ? ' checked' : '') + '>' +
          '<span class="swatch" style="background:' + esc(m.color) + '"></span><span>' + esc(m.shortTitle) + (m.chartMode === 'discrete_node' ? ' (离散)' : '') + '</span></label>'
      }).join('') +
      '</div>' +
      '<div class="rail-toggles">' +
      '<label><input type="checkbox" data-action="toggle-opt" value="treatment"' + (state.toggles.treatment ? ' checked' : '') + '> 显示顶部治疗泳道</label>' +
      '</div></aside>' +
      '<div class="timeline-main"><section class="chart-panel">' +
      '<div class="card-head"><div><span class="eyebrow">多指标归一化趋势</span><h3>腹膜间皮瘤病情一图秀</h3>' +
      '<p>时间轴 ' + esc(minD) + ' 至 ' + esc(maxD) + '；各指标独立 0–100% 归一化叠放，仅观察趋势形态。</p></div>' +
      '<div class="zoom"><button type="button" data-action="zoom-out">-</button><span>' + state.zoom + '%</span><button type="button" data-action="zoom-in">+</button></div></div>' +
      legendHtml +
      '<div class="chart-wrap" style="overflow-x:auto"><svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" style="width:' + state.zoom + '%;min-width:620px;height:auto;display:block">' +
      '<line x1="' + padL + '" y1="' + (H - padB) + '" x2="' + (W - padR) + '" y2="' + (H - padB) + '" stroke="#cbd5e1" stroke-width="1"/>' +
      '<text x="' + padL + '" y="' + (H - 12) + '" fill="#64748b" font-size="10.5">' + esc(minD) + '</text>' +
      '<text x="' + (W - padR) + '" y="' + (H - 12) + '" text-anchor="end" fill="#64748b" font-size="10.5">' + esc(maxD) + '</text>' +
      lanesSvg + curvesSvg +
      '</svg></div></section></div></div>'
  }

  /* ---------------- 4. 治疗历程（treatment：顶部+底部创建治疗按钮 + 专科弹窗） ---------------- */
  function renderTreatment(prof, sub) {
    var pt = prof.pathology || {}
    var surgs = prof.surgery || []
    var treats = prof.treatments || []

    var topHead = '<div class="card-head"><div><span class="eyebrow">治疗历程 · CRS+HIPEC / 全身方案 / 腹水引流</span>' +
      '<h3>' + esc(SUB_LABELS[sub] || '治疗历程') + '</h3>' +
      '<p>所有治疗事件均真实写入本机 SQLite <code>treatment_courses</code>，并同步映射至一图秀顶部泳道。</p></div>' +
      '<button type="button" class="primary" data-action="add-treatment">＋ 记录新治疗事件</button></div>'

    var bottomBar = '<div class="actions" style="margin-top:14px;justify-content:flex-end">' +
      '<button type="button" class="primary" data-action="add-treatment">＋ 记录新治疗事件</button></div>'

    if (sub === 'pathology') {
      return renderSubnav('treatment') +
        '<section class="card">' + topHead +
        '<div class="grid-2">' +
        '<div class="kpi-box"><div class="kpi-label">组织学亚型（原话照录）</div><div class="kpi-val" style="font-size:17px">' + esc(pt.histologyText || '待补充') + '</div><div class="small-note">' + esc(pt.subtypeDetail || '—') + '</div></div>' +
        '<div class="kpi-box"><div class="kpi-label">BAP1 / MTAP 状态</div><div class="kpi-val" style="font-size:17px">BAP1: ' + esc(pt.bap1Status || '未知') + ' · MTAP: ' + esc(pt.mtapCdkn2aStatus || '未知') + '</div><div class="small-note">Ki-67: ' + (pt.ki67Pct != null ? pt.ki67Pct + '%' : '未提及') + '</div></div>' +
        '</div>' +
        '<ul class="clean-list" style="margin-top:14px">' +
        '<li><b>取材部位：</b>' + esc(pt.biopsySite || '—') + '（' + esc(pt.specimenDate || '日期未填') + '）</li>' +
        '<li><b>免疫组化 IHC：</b>' + esc(pt.calretininWt1Ihc || '—') + '</li>' +
        '<li><b>石棉接触史：</b>' + esc(pt.asbestosExposureText || '未提及') + '</li>' +
        '<li><b>PCI 评估原文：</b>' + esc(pt.documentedPciText || '待补充') + '</li>' +
        '</ul>' + bottomBar + '</section>'
    }

    if (sub === 'surgery') {
      return renderSubnav('treatment') +
        '<section class="card">' + topHead +
        (surgs.length ? surgs.map(function (s) {
          return '<div class="subcard">' +
            '<div class="card-head"><div><h4>' + esc(s.procedureName) + '</h4><p>' + esc(s.surgeryDate) + ' · ' + esc(s.surgeonOrg || '示例医院') + '</p></div>' +
            '<span class="pill green">PCI ' + (s.pciScore != null ? s.pciScore : '—') + ' · ' + esc(s.ccScore || 'CC 待填') + '</span></div>' +
            '<ul class="clean-list">' +
            '<li><b>HIPEC 热灌注方案：</b>' + esc(s.hipecRegimen || '—') + (s.hipecTempC ? (' · ' + s.hipecTempC + '℃') : '') + (s.hipecDurationMin ? (' × ' + s.hipecDurationMin + ' 分钟') : '') + '</li>' +
            '<li><b>腹膜剥脱与切除范围：</b>' + esc(s.resectedOrgansText || '—') + '</li>' +
            (s.note ? '<li><b>备注：</b>' + esc(s.note) + '</li>' : '') +
            '</ul></div>'
        }).join('') : '<div class="empty"><h3>暂无 CRS+HIPEC 手术记录</h3><p>可点击「＋ 记录新治疗事件」录入手术或计划排期。</p></div>') +
        bottomBar + '</section>'
    }

    return renderSubnav('treatment') +
      '<section class="card">' + topHead +
      '<div class="table-wrap"><table class="data-table"><thead><tr><th>日期</th><th>类别</th><th>治疗事件名称</th><th>方案与参数（HIPEC 温度/时长/药物）</th><th>状态</th><th>机构</th></tr></thead><tbody>' +
      (treats.length ? treats.map(function (t) {
        var hipecStr = (t.hipecTempC || t.hipecDurationMin || t.hipecDrugs)
          ? (' [HIPEC: ' + [t.hipecDrugs, t.hipecTempC ? t.hipecTempC + '℃' : '', t.hipecDurationMin ? t.hipecDurationMin + 'min' : ''].filter(Boolean).join(' · ') + ']')
          : ''
        return '<tr><td>' + esc(t.startDate + (t.endDate ? ' ~ ' + t.endDate : '')) + '</td>' +
          '<td><span class="badge">' + esc(t.courseKind) + '</span></td>' +
          '<td><b>' + esc(t.title) + '</b></td>' +
          '<td>' + esc((t.regimenText || '—') + hipecStr) + '</td>' +
          '<td>' + esc(t.statusText || '已完成') + '</td>' +
          '<td>' + esc(t.org || '—') + '</td></tr>'
      }).join('') : '<tr><td colspan="6">暂无治疗事件记录</td></tr>') +
      '</tbody></table></div>' +
      (prof.actionPlan ? '<div class="callout" style="margin-top:14px"><b>医生行动计划（原文照录）：</b>' + esc(prof.actionPlan) + '</div>' : '') +
      bottomBar + '</section>'
  }

  /* ---------------- 5. 腹水与营养专护（care：4 个叶子路由） ---------------- */
  function renderCare(prof, sub) {
    if (sub === 'ascites') {
      var list = filterPublicRecords(prof.ascitesLogs)
      return renderSubnav('care') +
        '<section class="card"><div class="card-head"><div><span class="eyebrow">腹水穿刺与引流</span><h3>腹水穿刺与引流日志</h3></div>' +
        '<button type="button" class="primary" data-action="add-ascites">＋ 记录腹水引流</button></div>' +
        '<div class="table-wrap"><table class="data-table"><thead><tr><th>日期</th><th>操作方式</th><th>引流量</th><th>性状</th><th>白蛋白同步支持</th><th>症状缓解</th></tr></thead><tbody>' +
        (list.length ? list.map(function (a) {
          return '<tr><td>' + esc(a.loggedOn) + '</td><td>' + esc(a.procedureKind) + '</td><td><b>' + (a.volumeMl != null ? a.volumeMl + ' mL' : '—') + '</b></td><td>' + esc(a.fluidAppearance || '—') + '</td><td>' + esc(a.albuminSupplementText || '—') + '</td><td>' + esc(a.symptomReliefText || '—') + '</td></tr>'
        }).join('') : '<tr><td colspan="6">暂无腹水引流记录</td></tr>') +
        '</tbody></table></div></section>'
    }
    if (sub === 'circumference') {
      var listCw = filterPublicRecords(prof.circumferenceLogs)
      return renderSubnav('care') +
        '<section class="card"><div class="card-head"><div><span class="eyebrow">同体位可比组</span><h3>腹围与体重对称监测</h3></div>' +
        '<button type="button" class="primary" data-action="add-circumference">＋ 记录腹围与体重</button></div>' +
        '<div class="table-wrap"><table class="data-table"><thead><tr><th>日期</th><th>脐周腹围</th><th>空腹体重</th><th>体位协议</th><th>水肿观察</th><th>腹胀 NRS</th></tr></thead><tbody>' +
        (listCw.length ? listCw.map(function (c) {
          return '<tr><td>' + esc(c.measuredOn) + '</td><td><b>' + fmtNum(c.abdCircCm, 1) + ' cm</b></td><td><b>' + fmtNum(c.weightKg, 1) + ' kg</b></td><td>' + esc(c.postureProtocol) + '</td><td>' + esc(c.edemaNote || '—') + '</td><td>' + (c.bloatingNrs != null ? c.bloatingNrs + ' 分' : '—') + '</td></tr>'
        }).join('') : '<tr><td colspan="6">暂无腹围与体重记录</td></tr>') +
        '</tbody></table></div></section>'
    }
    if (sub === 'nutrition') {
      var listNu = filterPublicRecords(prof.nutritionLogs)
      return renderSubnav('care') +
        '<section class="card"><div class="card-head"><div><span class="eyebrow">围术期营养支持</span><h3>营养支持与白蛋白管理</h3></div>' +
        '<button type="button" class="primary" data-action="add-nutrition">＋ 记录营养日志</button></div>' +
        '<div class="table-wrap"><table class="data-table"><thead><tr><th>日期</th><th>支持方式</th><th>蛋白摄入记录</th><th>食欲 NRS</th><th>胃肠耐受</th></tr></thead><tbody>' +
        (listNu.length ? listNu.map(function (n) {
          return '<tr><td>' + esc(n.loggedOn) + '</td><td>' + esc(n.supportMode) + '</td><td>' + esc(n.proteinIntakeText || '—') + '</td><td>' + (n.appetiteNrs != null ? n.appetiteNrs + ' 分' : '—') + '</td><td>' + esc(n.giToleranceText || '—') + '</td></tr>'
        }).join('') : '<tr><td colspan="5">暂无营养记录</td></tr>') +
        '</tbody></table></div></section>'
    }
    var listSy = filterPublicRecords(prof.symptomLogs)
    return renderSubnav('care') +
      '<section class="card"><div class="card-head"><div><span class="eyebrow">主观自评离散记录</span><h3>腹胀疼痛与体能自评</h3></div>' +
      '<button type="button" class="primary" data-action="add-symptom">＋ 记录症状自评</button></div>' +
      '<div class="table-wrap"><table class="data-table"><thead><tr><th>日期</th><th>腹胀 NRS</th><th>腹痛 NRS</th><th>气促 NRS</th><th>体能自述</th><th>护理措施</th></tr></thead><tbody>' +
      (listSy.length ? listSy.map(function (s) {
        return '<tr><td>' + esc(s.loggedOn) + '</td><td>' + (s.bloatingNrs != null ? s.bloatingNrs : '—') + '</td><td>' + (s.painNrs != null ? s.painNrs : '—') + '</td><td>' + (s.dyspneaNrs != null ? s.dyspneaNrs : '—') + '</td><td>' + esc(s.ecogText || '—') + '</td><td>' + esc(s.careMeasure || '—') + '</td></tr>'
      }).join('') : '<tr><td colspan="6">暂无症状记录</td></tr>') +
      '</tbody></table></div></section>'
  }

  /* ---------------- 6. 临床试验（trials：35 号三要素 + .tc-score + 硬性排除） ---------------- */
  function trialPool() {
    if (Array.isArray(state.trialRecords) && state.trialRecords.length) return state.trialRecords
    return getData().TRIAL_SAMPLES || []
  }

  function renderTrialCard(prof, t) {
    var engine = global.PeritonealTrialMatch
    var itemList = engine ? engine.items(t, state.trialPrefs) : []
    var sc = engine ? engine.score(itemList) : { pct: null, ok: 0, m: 0, unknown: 1, tier: '需补充信息', reason: '未核实' }
    var isSaved = (prof.savedTrials || []).indexOf(t.nctId) >= 0
    var scoreCls = sc.pct === 0 ? ' rose' : (sc.pct != null && sc.pct >= 75 ? '' : ' yellow')
    var scoreVal = sc.pct == null ? '待补' : (sc.pct + ' 分')

    return '<article class="card trial-card" data-nct="' + esc(t.nctId) + '">' +
      '<div style="display:flex;gap:14px;justify-content:space-between;align-items:flex-start">' +
      '<div style="min-width:0;flex:1">' +
      '<div class="eyebrow">' + esc(t.nctId) + ' · ' + esc(t.studyType || t.rawStudyType || '研究') + ' · ' + esc(t.overallStatus || 'UNKNOWN') + '</div>' +
      '<h3 style="margin:4px 0 6px">' + esc(t.title) + '</h3>' +
      '<p class="small-note">登记状态：未核实（快照 ' + esc(t.snapshotDate || '2026-11-24') + '）· 不是入组资格，请以官方登记页与主诊医生为准。</p>' +
      '</div>' +
      '<div class="tc-score' + scoreCls + '">' +
      '<small>登记字段符合度</small>' +
      '<b>' + esc(scoreVal) + '</b>' +
      '<small>' + sc.ok + ' / ' + sc.m + ' 项对得上</small>' +
      '<small>' + esc(sc.tier) + '</small>' +
      '</div></div>' +
      '<div class="trial-three-elements">' +
      '<div class="trial-elem-col"><h4>① 患者基线</h4><p>适应症：' + esc((t.conditions || []).join(' / ') || '腹膜间皮瘤') + '；地区：' + esc((t.countries || []).join(' / ') || '待核') + (t.hasChinaSite ? '（含中国中心）' : '') + '</p></div>' +
      '<div class="trial-elem-col"><h4>② 入组匹配条件（三态对照）</h4><p>' +
      itemList.map(function (it) { return esc(it.state + ' ' + it.label) }).join('<br>') +
      '</p></div>' +
      '<div class="trial-elem-col"><h4>③ 临床终点与结果</h4><p>干预措施：' + esc((t.interventions || []).join(' / ') || '见方案原文') + '；阶段：' + esc((t.phases || []).join('/') || '待确认，需核方案原文') + '。</p></div>' +
      '</div>' +
      '<div class="actions" style="margin-top:10px">' +
      '<button type="button" data-action="toggle-save-trial" data-nct="' + esc(t.nctId) + '">' + (isSaved ? '★ 已收藏' : '☆ 收藏待问') + '</button>' +
      (t.sourceUrl ? '<button type="button" data-action="open-external" data-url="' + esc(t.sourceUrl) + '">官方登记页 ↗</button>' : '') +
      '</div></article>'
  }

  function renderTrials(prof, sub) {
    var pool = trialPool()
    var kw = String(state.trialPrefs.kw || '').trim().toLowerCase()
    var list = pool.filter(function (t) {
      if (sub === 'saved' && (prof.savedTrials || []).indexOf(t.nctId) < 0) return false
      if (kw && JSON.stringify(t).toLowerCase().indexOf(kw) < 0) return false
      return true
    })

    return renderSubnav('trials') +
      '<section class="card">' +
      '<div class="card-head"><div><span class="eyebrow">ClinicalTrials.gov API v2 快照（' + state.trialSnapshotTotal + ' 项 · 2026-11-24）</span>' +
      '<h3>腹膜间皮瘤临床试验对照</h3>' +
      '<p>登记状态一律标为「未核实」；含待确认项（需核方案原文）；健康人群/预防性疫苗试验自动硬性排除（pct=0）。</p></div></div>' +
      '<div class="toolbar">' +
      '<select id="trial-type" aria-label="研究类型偏好">' +
      '<option value="all"' + (state.trialPrefs.type === 'all' ? ' selected' : '') + '>全部研究类型</option>' +
      '<option value="interventional"' + (state.trialPrefs.type === 'interventional' ? ' selected' : '') + '>干预性研究</option>' +
      '<option value="observational"' + (state.trialPrefs.type === 'observational' ? ' selected' : '') + '>观察性研究</option>' +
      '</select>' +
      '<select id="trial-region" aria-label="中心地区偏好">' +
      '<option value="all"' + (state.trialPrefs.region === 'all' ? ' selected' : '') + '>全部国家/地区</option>' +
      '<option value="china"' + (state.trialPrefs.region === 'china' ? ' selected' : '') + '>优先含中国中心</option>' +
      '</select>' +
      '<select id="trial-pathway" aria-label="治疗路径偏好">' +
      '<option value="all"' + (state.trialPrefs.pathway === 'all' ? ' selected' : '') + '>全部治疗路径</option>' +
      '<option value="crs_hipec"' + (state.trialPrefs.pathway === 'crs_hipec' ? ' selected' : '') + '>CRS+HIPEC 局部热灌注</option>' +
      '<option value="systemic_immuno"' + (state.trialPrefs.pathway === 'systemic_immuno' ? ' selected' : '') + '>全身化疗 / 免疫 / 间皮素靶向</option>' +
      '</select>' +
      '<input id="trial-kw" type="search" value="' + esc(state.trialPrefs.kw) + '" placeholder="筛选 NCT 号、药物或关键词…">' +
      '</div></section>' +
      (list.length ? list.slice(0, 20).map(function (t) { return renderTrialCard(prof, t) }).join('') :
        '<section class="card"><div class="empty"><h3>没有匹配的试验</h3><p>可清空关键词或切换筛选条件重试。</p></div></section>')
  }

  /* ---------------- 7. 资料与化验（records） ---------------- */
  function renderRecords(prof, sub) {
    if (sub === 'mineru') {
      return renderSubnav('records') +
        '<section class="card"><div class="card-head"><div><span class="eyebrow">18 号 v2 文档解析流水线</span><h3>MinerU 报告解析与本机文本抽取</h3></div></div>' +
        '<p class="small-note">支持本机纯文本（TXT/MD/CSV）零外发抽取 CA125、SMRP、腹围、体重、ALB、Hb、eGFR、腹胀自评 8 项指标；PDF/图片云解析须先在设置页保存本人 MinerU Token 并显式同意上传。</p>' +
        '<div class="dialog-field" style="margin-top:10px"><span>粘贴化验单/出院小结文本（本机抽取不上传）</span>' +
        '<textarea id="local-extract-text" rows="4" placeholder="例如：2026-11-22 CA125: 38.5 U/mL；白蛋白: 40.2 g/L；eGFR: 78 mL/min"></textarea></div>' +
        '<div class="actions" style="margin-top:10px"><button type="button" class="primary" data-action="run-local-extract">本机抽取进入待核对队列</button></div>' +
        '</section>'
    }
    if (sub === 'candidates') {
      return renderSubnav('records') +
        '<section class="card"><div class="card-head"><div><span class="eyebrow">四层隔离 · in_use=0</span><h3>待核对候选队列（' + state.candidates.length + ' 条）</h3></div></div>' +
        (state.candidates.length ? '<ul class="clean-list">' + state.candidates.map(function (c) {
          return '<li><b>' + esc(c.metricName || c.metricCode) + '</b>: ' + esc(c.valueText) + ' ' + esc(c.unitRaw || '') + '（' + esc(c.occurredAt || '日期未填') + '） ' +
            '<button type="button" data-action="verify-cand" data-id="' + esc(c.candidateId) + '">核对入库</button></li>'
        }).join('') + '</ul>' : '<div class="empty"><h3>待核对队列为空</h3><p>在 MinerU 文档解析页抽取指标后，候选条目会先进入此处等待人工核对。</p></div>') +
        '</section>'
    }

    var reps = filterPublicRecords(prof.reports)
    var docs = filterPublicRecords(prof.docs)
    return renderSubnav('records') +
      '<section class="card"><div class="card-head"><div><span class="eyebrow">已登记报告与文件</span><h3>资料库与报告原文</h3></div>' +
      '<button type="button" data-action="open-pv-pathology">整页查看报告 ↗</button></div>' +
      '<div class="table-wrap"><table class="data-table"><thead><tr><th>报告标题</th><th>类型</th><th>日期</th><th>摘要</th><th>操作</th></tr></thead><tbody>' +
      reps.map(function (r) {
        return '<tr><td><b>' + esc(r.title) + '</b></td><td>' + esc(r.kind) + '</td><td>' + esc(r.reportedOn || '—') + '</td><td>' + esc(r.keyFinding || '') + '</td>' +
          '<td><button type="button" data-action="open-pv-report" data-id="' + esc(r.id) + '">整页查看</button></td></tr>'
      }).join('') +
      '</tbody></table></div>' +
      '<h4 style="margin-top:16px">已归档文件（' + docs.length + ' 份）</h4>' +
      '<ul class="clean-list">' + docs.map(function (d) { return '<li>' + esc(d.name) + ' · ' + esc(d.docType) + ' · ' + esc(d.state) + '</li>' }).join('') + '</ul>' +
      '</section>'
  }

  /* ---------------- 8. 复诊与私密（visits） ---------------- */
  function renderVisits(prof, sub) {
    var privCount = countPrivateRecords(prof)
    if (sub === 'feelings') {
      var feels = prof.feelings || []
      return renderSubnav('visits') +
        '<section class="card priv-zone">' +
        '<div class="card-head"><div><span class="eyebrow">强隔离私密区（is_private=1）</span><h3>私密感受与家属照护备忘</h3>' +
        '<p>已自动隔离 ' + privCount + ' 条私密记录：绝不进入看板摘要、复诊导出单与 AI 对话上下文。</p></div>' +
        '<button type="button" class="primary" data-action="add-feeling">＋ 写一条私密感受</button></div>' +
        (feels.length ? feels.map(function (f) {
          return '<div class="subcard"><b>' + esc(f.topic || '私密记录') + '</b> · <span class="small-note">' + esc(f.notedOn) + ' · ' + esc(f.author || '本人') + '</span><p style="margin:6px 0 0">' + esc(f.body) + '</p></div>'
        }).join('') : '<div class="empty"><h3>暂无私密记录</h3></div>') +
        '</section>'
    }
    if (sub === 'hospitals') {
      var hosps = prof.hospitals || []
      return renderSubnav('visits') +
        '<section class="card"><div class="card-head"><div><span class="eyebrow">就诊机构</span><h3>就诊医院信息</h3></div>' +
        '<button type="button" class="primary" data-action="add-hospital">＋ 添加就诊医院</button></div>' +
        '<div class="table-wrap"><table class="data-table"><thead><tr><th>医院名称</th><th>科室/MDT</th><th>诊区/联系方式</th></tr></thead><tbody>' +
        hosps.map(function (h) { return '<tr><td><b>' + esc(h.name) + '</b></td><td>' + esc(h.dept || '—') + '</td><td>' + esc(h.contact || '—') + '</td></tr>' }).join('') +
        '</tbody></table></div></section>'
    }

    var qs = filterPublicRecords(prof.visitPrep)
    return renderSubnav('visits') +
      '<section class="card"><div class="card-head"><div><span class="eyebrow">复诊准备（仅公开记录 · 已自动隔离 ' + privCount + ' 条私密记录）</span><h3>复诊问题清单与一页纸导出</h3></div>' +
      '<div class="actions"><button type="button" data-action="add-visit-q">＋ 添加待问问题</button>' +
      '<button type="button" class="primary" data-action="export-visit">导出复诊摘要（不含私密）</button></div></div>' +
      '<ul class="clean-list">' +
      qs.map(function (q) { return '<li><b>[' + esc(q.sourceRef || '待问') + ']</b> ' + esc(q.content) + '</li>' }).join('') +
      '</ul></section>'
  }

  /* ---------------- 9. 全局设置（settings） ---------------- */
  function renderSettings(prof, sub) {
    if (sub === 'mineru') {
      return renderSubnav('settings') +
        '<section class="card"><div class="card-head"><div><span class="eyebrow">云解析密钥（0600 本机保存）</span><h3>MinerU Token 设置</h3></div></div>' +
        '<p class="small-note">当前状态：' + (state.mineruTokenStatus.configured ? ('已配置（' + esc(state.mineruTokenStatus.masked) + '）') : '未配置（仅本机 TXT/MD/CSV 抽取可用）') + '</p>' +
        '<div class="toolbar"><input id="mineru-token-input" type="password" placeholder="粘贴 MinerU API Token（仅存本机 0600 文件）">' +
        '<button type="button" class="primary" data-action="save-mineru-token">保存 Token</button></div></section>'
    }
    if (sub === 'snapshot') {
      var meta = getData().TRIAL_SNAPSHOT_META || {}
      return renderSubnav('settings') +
        '<section class="card"><div class="card-head"><div><span class="eyebrow">离线临床试验库</span><h3>临床试验快照状态</h3></div></div>' +
        '<ul class="clean-list">' +
        '<li><b>数据来源：</b>' + esc(meta.source || 'ClinicalTrials.gov API v2') + '</li>' +
        '<li><b>快照日期：</b>' + esc(meta.snapshotDate || '2026-11-24') + '</li>' +
        '<li><b>实采总数：</b>' + esc(String(state.trialSnapshotTotal || meta.totalRecords || 91)) + ' 项（直接含腹膜间皮瘤关键词 ' + esc(String(meta.relevantCount || 67)) + ' 项，招募中 ' + esc(String(meta.recruitingCount || 18)) + ' 项，含中国中心 ' + esc(String(meta.chinaSiteCount || 6)) + ' 项）</li>' +
        '<li><b>诚实边界：</b>登记状态一律「未核实」，不代表有效或可入组。</li>' +
        '</ul></section>'
    }
    return renderSubnav('settings') +
      '<section class="card"><div class="card-head"><div><span class="eyebrow">本机优先持久化</span><h3>本机安全资料目录</h3></div></div>' +
      '<p class="small-note">当前目录：<code>' + esc(state.dataDir || '默认 SQLite 根目录（由宿主 config.root 提供）') + '</code></p>' +
      '<div class="toolbar"><input id="data-dir-input" type="text" value="' + esc(state.dataDir) + '" placeholder="输入专用资料目录绝对路径（非桌面/下载/主目录/tmp）">' +
      '<button type="button" class="primary" data-action="save-data-dir">切换目录</button></div></section>'
  }

  /* ---------------- 主渲染 ---------------- */
  function render() {
    var prof = currentProfile()
    var main = $('#main')
    if (!main || !prof) return
    syncChrome()
    renderNav()
    var sub = activeSub(state.page)
    var html = ''
    if (state.page === 'dashboard') html = renderDashboard(prof, sub)
    else if (state.page === 'metrics') html = renderMetrics(prof, sub)
    else if (state.page === 'timeline') html = renderTimeline(prof, sub)
    else if (state.page === 'treatment') html = renderTreatment(prof, sub)
    else if (state.page === 'care') html = renderCare(prof, sub)
    else if (state.page === 'trials') html = renderTrials(prof, sub)
    else if (state.page === 'records') html = renderRecords(prof, sub)
    else if (state.page === 'visits') html = renderVisits(prof, sub)
    else if (state.page === 'settings') html = renderSettings(prof, sub)
    main.innerHTML = html
  }

  /* ---------------- 弹窗与 SQLite 真实写入 ---------------- */
  function openDialog(eyebrow, title, bodyHtml) {
    var dlg = $('#dialog')
    if (!dlg) return
    $('#dialog-eyebrow').textContent = eyebrow
    $('#dialog-title').textContent = title
    $('#dialog-body').innerHTML = bodyHtml
    if (typeof dlg.showModal === 'function') dlg.showModal()
    else dlg.setAttribute('open', '')
  }

  function closeDialog() {
    var dlg = $('#dialog')
    if (!dlg) return
    if (typeof dlg.close === 'function') dlg.close()
    else dlg.removeAttribute('open')
  }

  function postRecord(kind, payload, isPrivate) {
    var prof = currentProfile()
    return fetch(apiBaseUrl() + '/api/records', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ kind: kind, profileKey: prof.id, payload: payload, private: !!isPrivate })
    }).then(function (r) {
      if (!r.ok) return r.json().then(function (e) { throw new Error(e.detail || e.error || '写入失败') })
      return r.json()
    })
  }

  function openAddTreatmentDialog() {
    var today = getData().TODAY || '2026-11-24'
    openDialog('治疗历程记录 · 落库 SQLite', '＋ 记录新治疗事件',
      '<form id="form-add-treatment" class="dialog-form" style="display:grid;gap:10px">' +
      '<label class="dialog-field"><span>治疗类别</span>' +
      '<select name="courseKind">' +
      '<option value="crs_hipec">CRS+HIPEC 肿瘤细胞减灭术 + 腹腔热灌注化疗</option>' +
      '<option value="systemic_chemo">全身化疗（培美曲塞 + 顺铂/卡铂）</option>' +
      '<option value="immuno">免疫治疗（双免 / PD-1 联合）</option>' +
      '<option value="ascites_drainage">腹水穿刺引流 / 腹腔局部给药</option>' +
      '<option value="maintenance">维持治疗 / 其他</option>' +
      '</select></label>' +
      '<label class="dialog-field"><span>治疗事件名称 *</span><input name="title" required placeholder="如 CRS+HIPEC 手术 / 培美曲塞+卡铂第1周期"></label>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">' +
      '<label class="dialog-field"><span>开始日期 *</span><input name="startDate" type="date" required value="' + esc(today) + '"></label>' +
      '<label class="dialog-field"><span>结束日期（进行中可空）</span><input name="endDate" type="date"></label>' +
      '</div>' +
      '<label class="dialog-field"><span>方案/手术原话</span><input name="regimenText" placeholder="如 顺铂75mg/m² + 多柔比星15mg/m² 腹腔热灌注"></label>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px">' +
      '<label class="dialog-field"><span>HIPEC 温度 (℃)</span><input name="hipecTempC" type="number" step="0.1" placeholder="41.5"></label>' +
      '<label class="dialog-field"><span>HIPEC 时长 (分钟)</span><input name="hipecDurationMin" type="number" step="1" placeholder="90"></label>' +
      '<label class="dialog-field"><span>灌注/核心药物</span><input name="hipecDrugs" placeholder="顺铂 + 多柔比星"></label>' +
      '</div>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">' +
      '<label class="dialog-field"><span>执行状态</span><select name="statusText"><option value="已完成">已完成</option><option value="进行中">进行中</option><option value="计划中">计划中</option></select></label>' +
      '<label class="dialog-field"><span>就诊医院/科室</span><input name="org" placeholder="如 示例医院腹膜肿瘤外科"></label>' +
      '</div>' +
      '<label class="dialog-field"><span>备注</span><input name="note" placeholder="如 术中 PCI 评分、CC 完整度或耐受情况"></label>' +
      '<div class="actions"><button type="button" data-action="dialog-close">取消</button><button type="submit" class="primary">保存到本机 SQLite</button></div>' +
      '</form>')
    var form = $('#form-add-treatment')
    if (form) {
      form.addEventListener('submit', function (ev) {
        ev.preventDefault()
        var fd = new FormData(form)
        var payload = {
          courseKind: fd.get('courseKind'),
          title: String(fd.get('title') || '').trim(),
          startDate: fd.get('startDate'),
          endDate: fd.get('endDate') || null,
          regimenText: fd.get('regimenText') || '',
          hipecTempC: fd.get('hipecTempC') ? Number(fd.get('hipecTempC')) : null,
          hipecDurationMin: fd.get('hipecDurationMin') ? Number(fd.get('hipecDurationMin')) : null,
          hipecDrugs: fd.get('hipecDrugs') || null,
          statusText: fd.get('statusText') || '已完成',
          org: fd.get('org') || '',
          note: fd.get('note') || ''
        }
        var prof = currentProfile()
        postRecord('treatment', payload, false).then(function (res) {
          prof.treatments.push(Object.assign({ id: 'tr-' + res.id }, payload))
          closeDialog()
          render()
          toast('已记录治疗事件并持久化到 SQLite')
        }).catch(function (err) {
          if (location.protocol === 'file:') {
            prof.treatments.push(Object.assign({ id: 'tr-local-' + Date.now() }, payload))
            closeDialog()
            render()
            toast('演示态已添加治疗事件（接入 DSH 后将持久化至 SQLite）')
          } else {
            toast('保存失败：' + err.message)
          }
        })
      })
    }
  }

  function openProfilesDialog() {
    var list = getData().profiles || []
    var cur = currentProfile()
    openDialog('档案管理（唯一源）', '切换或新建患者档案',
      '<div style="display:grid;gap:8px">' +
      list.map(function (p) {
        var active = cur && p.id === cur.id
        return '<button type="button" class="profile-choice" data-action="switch-profile" data-id="' + esc(p.id) + '" style="text-align:left;padding:10px 12px;border-radius:10px;border:1px solid ' + (active ? 'var(--accent)' : 'var(--line)') + ';background:' + (active ? 'var(--accent-soft)' : 'var(--surface)') + '">' +
          '<b>' + esc(p.name) + '</b>' + (p.isDemo ? ' <span class="badge">演示档案</span>' : ' <span class="badge">本机档案</span>') +
          '<div class="small-note">' + esc(p.tag || '个人随访档案') + '</div></button>'
      }).join('') +
      '<hr style="border:0;border-top:1px solid var(--line);margin:6px 0">' +
      '<form id="form-add-profile" style="display:grid;gap:8px">' +
      '<label class="dialog-field"><span>新建档案名称 / 昵称 *</span><input name="name" required placeholder="如 张先生 / 本人随访"></label>' +
      '<label class="dialog-field"><span>病情阶段标签（可选）</span><input name="meta" placeholder="如 上皮样腹膜间皮瘤 · CRS+HIPEC 术后"></label>' +
      '<div class="actions"><button type="submit" class="primary" data-action="add-profile">＋ 新建档案</button></div>' +
      '</form></div>')
    var form = $('#form-add-profile')
    if (form) {
      form.addEventListener('submit', function (ev) {
        ev.preventDefault()
        var fd = new FormData(form)
        var name = String(fd.get('name') || '').trim()
        var meta = String(fd.get('meta') || '').trim()
        fetch(apiBaseUrl() + '/api/subjects', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ name: name, meta: meta })
        }).then(function (r) {
          if (!r.ok) return r.json().then(function (e) { throw new Error(e.detail || e.error || '新建失败') })
          return r.json()
        }).then(function (res) {
          var newProf = {
            id: res.profileKey, name: name, tag: meta || '个人腹膜间皮瘤随访档案', headline: '个人随访档案',
            isDemo: false, pathology: {}, surgery: [], treatments: [], labs: [], ascitesLogs: [],
            circumferenceLogs: [], nutritionLogs: [], symptomLogs: [], meds: [], visitPrep: [],
            feelings: [], reports: [], docs: [], hospitals: [], savedTrials: []
          }
          getData().profiles.push(newProf)
          state.profileId = res.profileKey
          closeDialog()
          render()
          toast('已新建档案：' + name)
        }).catch(function (err) {
          toast('新建失败：' + err.message)
        })
      })
    }
  }

  function openAddLabDialog(presetKey) {
    var today = getData().TODAY || '2026-11-24'
    var defs = getData().METRIC_DEFS || []
    openDialog('化验与监测录入 · 落库 SQLite', '＋ 录入指标数值',
      '<form id="form-add-lab" style="display:grid;gap:10px">' +
      '<label class="dialog-field"><span>指标 *</span><select name="metricKey">' +
      defs.map(function (m) { return '<option value="' + esc(m.key) + '"' + (presetKey === m.key ? ' selected' : '') + '>' + esc(m.title) + ' (' + esc(m.unit) + ')</option>' }).join('') +
      '</select></label>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">' +
      '<label class="dialog-field"><span>日期 *</span><input name="date" type="date" required value="' + esc(today) + '"></label>' +
      '<label class="dialog-field"><span>数值 *</span><input name="value" type="number" step="0.01" required></label>' +
      '</div>' +
      '<label class="dialog-field"><span>阶段标签</span><input name="carePhase" value="随访期"></label>' +
      '<div class="actions"><button type="button" data-action="dialog-close">取消</button><button type="submit" class="primary">保存</button></div>' +
      '</form>')
    var form = $('#form-add-lab')
    if (form) {
      form.addEventListener('submit', function (ev) {
        ev.preventDefault()
        var fd = new FormData(form)
        var mk = fd.get('metricKey')
        var def = metricDef(mk)
        var payload = {
          metricKey: mk,
          date: fd.get('date'),
          value: Number(fd.get('value')),
          unit: def ? def.unit : '',
          carePhase: fd.get('carePhase') || '随访期',
          method: '手工录入',
          org: '本人自录'
        }
        var prof = currentProfile()
        postRecord('lab', payload, false).then(function (res) {
          prof.labs.push(Object.assign({ id: 'lab-' + res.id, private: false }, payload))
          closeDialog()
          render()
          toast('化验指标已保存到 SQLite')
        }).catch(function (err) { toast('保存失败：' + err.message) })
      })
    }
  }

  /* ---------------- 全局事件代理 ---------------- */
  function bindEvents() {
    document.addEventListener('click', function (ev) {
      var btn = ev.target.closest('[data-page]')
      if (btn) {
        state.page = btn.getAttribute('data-page')
        render()
        return
      }
      var subBtn = ev.target.closest('[data-sub]')
      if (subBtn) {
        state.sub[state.page] = subBtn.getAttribute('data-sub')
        render()
        return
      }
      var actEl = ev.target.closest('[data-action]')
      if (!actEl) return
      var act = actEl.getAttribute('data-action')
      var prof = currentProfile()

      if (act === 'dialog-close') { closeDialog(); return }
      if (act === 'profiles') { openProfilesDialog(); return }
      if (act === 'switch-profile') {
        state.profileId = actEl.getAttribute('data-id')
        closeDialog()
        render()
        return
      }
      if (act === 'settings') { state.page = 'settings'; render(); return }
      if (act === 'font') { state.largeFont = !state.largeFont; syncChrome(); return }
      if (act === 'agent-toggle') { state.agentOpen = !state.agentOpen; syncAgentPane(); return }
      if (act === 'agent-hide') { state.agentOpen = false; syncAgentPane(); return }
      if (act === 'about') {
        openDialog('关于小腹宝 PeriPal', '小腹宝 PeriPal · 腹膜间皮瘤工作台 ' + APP_INFO.version,
          '<p>面向腹膜间皮瘤（Peritoneal Mesothelioma · NCCN #41）患者与照护者的本机优先工作台。</p>' +
          '<p class="small-note">仅回顾，不解读；不做诊断、不分期推算、不推荐用药；私密记录（is_private=1）在看板摘要、复诊导出、AI 上下文三出口严格隔离。</p>')
        return
      }
      if (act === 'flip-card') {
        var k = actEl.getAttribute('data-key')
        state.flipped[k] = !state.flipped[k]
        render()
        return
      }
      if (act === 'add-treatment') { openAddTreatmentDialog(); return }
      if (act === 'add-lab') { openAddLabDialog(); return }
      if (act === 'add-lab-for') { openAddLabDialog(actEl.getAttribute('data-key')); return }
      if (act === 'zoom-in') { state.zoom = Math.min(180, state.zoom + 20); render(); return }
      if (act === 'zoom-out') { state.zoom = Math.max(80, state.zoom - 20); render(); return }
      if (act === 'open-pv-pathology') { initPageView(); if (pv) pv.open('pathology'); return }
      if (act === 'open-pv-chart') { initPageView(); if (pv) pv.open('chart'); return }
      if (act === 'open-pv-labs') { initPageView(); if (pv) pv.open('labs'); return }
      if (act === 'open-pv-report') { initPageView(); if (pv) pv.open('report-raw', { reportId: actEl.getAttribute('data-id') }); return }
      if (act === 'ask-agent-summary' || act === 'export-visit') {
        var qs = filterPublicRecords(prof.visitPrep).map(function (q) { return '- ' + q.content }).join('\n')
        var summary = '【小腹宝 PeriPal 公开随访摘要（已自动隔离 ' + countPrivateRecords(prof) + ' 条私密记录）】\n' +
          '档案：' + prof.name + '（' + (prof.tag || '') + '）\n' +
          '主线：' + (prof.headline || '无') + '\n' +
          '待问清单：\n' + (qs || '无')
        if (act === 'ask-agent-summary') sendToHostAgent(summary)
        else openDialog('复诊摘要导出（不含私密）', '已自动隔离 ' + countPrivateRecords(prof) + ' 条私密记录',
          '<pre style="white-space:pre-wrap;font-family:inherit;line-height:1.7">' + esc(summary) + '</pre>')
        return
      }
      if (act === 'toggle-save-trial') {
        var nct = actEl.getAttribute('data-nct')
        var idx = (prof.savedTrials || []).indexOf(nct)
        if (idx >= 0) prof.savedTrials.splice(idx, 1)
        else prof.savedTrials.push(nct)
        render()
        toast(idx >= 0 ? '已取消收藏 ' + nct : '已收藏 ' + nct)
        return
      }
      if (act === 'open-external') {
        var url = actEl.getAttribute('data-url')
        if (global.parent && global.parent !== global) global.parent.postMessage({ type: 'peritoneal:open-external', url: url }, global.location.origin)
        else global.open(url, '_blank', 'noopener,noreferrer')
        return
      }
      if (act === 'save-data-dir') {
        var inpDir = $('#data-dir-input')
        var dirVal = inpDir ? inpDir.value.trim() : ''
        if (isForbiddenDir(dirVal)) { toast('主目录/桌面/下载根目录/tmp 不可作为资料目录'); return }
        fetch(apiBaseUrl() + '/api/root', {
          method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ dir: dirVal })
        }).then(function (r) { return r.json().then(function (b) { if (!r.ok) throw new Error(b.error); return b }) })
          .then(function (b) { state.dataDir = b.dir; render(); toast('资料目录已切换：' + b.dir) })
          .catch(function (e) { toast('切换失败：' + e.message) })
        return
      }
      if (act === 'open-store') { state.page = 'settings'; state.sub.settings = 'workspace'; render(); return }
      if (act === 'add-feeling') {
        var bodyTxt = global.prompt('记录一条私密感受（默认 is_private=1，三出口隔离）：')
        if (!bodyTxt || !bodyTxt.trim()) return
        var fp = { kind: 'feel', notedOn: getData().TODAY || '2026-11-24', topic: '个人感受', body: bodyTxt.trim(), author: '本人' }
        postRecord('feelings', fp, true).then(function (res) {
          prof.feelings.push(Object.assign({ id: 'feel-' + res.id, private: true }, fp))
          render()
          toast('已写入私密区（三出口已隔离）')
        }).catch(function (e) { toast('保存失败：' + e.message) })
        return
      }
      if (act === 'add-visit-q') {
        var qTxt = global.prompt('添加复诊待问问题：')
        if (!qTxt || !qTxt.trim()) return
        var vp = { itemKind: 'question', content: qTxt.trim(), sourceRef: '本人补充', addedOn: getData().TODAY || '2026-11-24' }
        postRecord('visit_prep', vp, false).then(function (res) {
          prof.visitPrep.push(Object.assign({ id: 'vp-' + res.id, selectedForExport: true, answered: false, private: false }, vp))
          render()
          toast('已添加复诊待问')
        }).catch(function (e) { toast('保存失败：' + e.message) })
        return
      }
      if (act === 'add-hospital') {
        var hName = global.prompt('输入就诊医院名称：')
        if (!hName || !hName.trim()) return
        var hDept = global.prompt('输入科室（如 腹膜肿瘤外科）：') || ''
        fetch(apiBaseUrl() + '/api/hospitals', {
          method: 'POST', headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ profileKey: prof.id, name: hName.trim(), dept: hDept.trim(), contact: '' })
        }).then(function (r) { if (!r.ok) throw new Error('写入失败'); return r.json() })
          .then(function (res) {
            prof.hospitals.push({ id: 'h-' + res.id, name: hName.trim(), dept: hDept.trim(), contact: '' })
            render()
            toast('医院已保存')
          }).catch(function (e) { toast(e.message) })
        return
      }
      if (act === 'run-local-extract') {
        var txtEl = $('#local-extract-text')
        var txt = txtEl ? txtEl.value.trim() : ''
        if (!txt) { toast('请先粘贴检验文本'); return }
        fetch(apiBaseUrl() + '/api/mineru/import', {
          method: 'POST', headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ profileKey: prof.id, files: [{ name: 'paste.txt', size: txt.length }] })
        }).then(function (r) { return r.json() })
          .then(function (b) {
            return fetch(apiBaseUrl() + '/api/mineru/extract-local', {
              method: 'POST', headers: { 'content-type': 'application/json' },
              body: JSON.stringify({ batchRowId: b.batchRowId, name: 'paste.txt', text: txt })
            }).then(function (r) { return r.json() })
          }).then(function (res) {
            state.candidates = (res.candidates || []).concat(state.candidates)
            state.sub.records = 'candidates'
            render()
            toast(res.note || '抽取完成')
          }).catch(function (e) { toast('抽取失败：' + e.message) })
        return
      }
      if (act === 'verify-cand') {
        var cid = Number(actEl.getAttribute('data-id'))
        fetch(apiBaseUrl() + '/api/mineru/verify', {
          method: 'POST', headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ profileKey: prof.id, acceptIds: [cid] })
        }).then(function (r) { return r.json() })
          .then(function (res) {
            state.candidates = state.candidates.filter(function (c) { return c.candidateId !== cid })
            render()
            toast(res.note || '已核对入库')
          }).catch(function (e) { toast('核对失败：' + e.message) })
        return
      }
      if (act === 'save-mineru-token') {
        var tokEl = $('#mineru-token-input')
        var tok = tokEl ? tokEl.value.trim() : ''
        fetch(apiBaseUrl() + '/api/mineru/token', {
          method: 'POST', headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ token: tok })
        }).then(function (r) { return r.json() })
          .then(function (res) {
            if (!res.ok) throw new Error(res.error || '保存失败')
            state.mineruTokenStatus = { configured: true, masked: res.masked }
            render()
            toast(res.note || 'Token 已保存')
          }).catch(function (e) { toast(e.message) })
      }
    })

    document.addEventListener('change', function (ev) {
      var t = ev.target
      if (!t) return
      if (t.matches('[data-action="toggle-metric"]')) {
        var k = t.value
        var idx = state.sel.indexOf(k)
        if (t.checked && idx < 0) state.sel.push(k)
        if (!t.checked && idx >= 0) state.sel.splice(idx, 1)
        render()
      } else if (t.matches('[data-action="toggle-opt"]')) {
        state.toggles[t.value] = t.checked
        render()
      } else if (t.id === 'trial-type') {
        state.trialPrefs.type = t.value; render()
      } else if (t.id === 'trial-region') {
        state.trialPrefs.region = t.value; render()
      } else if (t.id === 'trial-pathway') {
        state.trialPrefs.pathway = t.value; render()
      }
    })

    document.addEventListener('input', function (ev) {
      if (ev.target && ev.target.id === 'trial-kw') {
        state.trialPrefs.kw = ev.target.value
        render()
      }
    })
  }

  function boot() {
    var list = getData().profiles || []
    if (!state.profileId && list.length) state.profileId = list[0].id
    initPageView()
    bindEvents()
    render()
  }

  global.PERITONEAL_APP = {
    APP_INFO: APP_INFO,
    PAGES: PAGES,
    ROUTES: ROUTES,
    state: state,
    render: render,
    filterPublicRecords: filterPublicRecords
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot)
  else boot()
})(typeof window !== 'undefined' ? window : globalThis)


/* ── 开发版/宿主态数据源（scripts/migrate-public.mjs 注入点；原型无此块）── */
;(function () {
  var apiBase = "__API_BASE__"
  if (location.protocol === 'file:') return
  if (window.parent !== window) {
    var dieIds = ['agent-pane', 'agent-splitter', 'agent-toggle']
    for (var i = 0; i < dieIds.length; i++) {
      var dead = document.getElementById(dieIds[i])
      if (dead && dead.parentNode) dead.parentNode.removeChild(dead)
    }
  }
  window.PERITONEAL_API_BASE = apiBase
  fetch(apiBase + '/api/bootstrap').then(function (r) {
    if (!r.ok) throw new Error('HTTP ' + r.status)
    return r.json()
  }).then(function (b) {
    if (!b || !Array.isArray(b.profiles) || !b.profiles.length || b.TODAY == null) throw new Error('bootstrap 形状不符')
    window.DEMO_DATA.TODAY = b.TODAY
    window.DEMO_DATA.profiles = b.profiles
    if (Array.isArray(b.METRIC_DEFS) && b.METRIC_DEFS.length) window.DEMO_DATA.METRIC_DEFS = b.METRIC_DEFS
    var app = window.PERITONEAL_APP
    if (app && app.render) {
      app.state.profileId = b.profiles[0].id
      app.render()
    }
  }).catch(function (e) {
    console.warn('[peripal] bootstrap 不可用，继续使用演示数据：', String((e && e.message) || e))
  })
  fetch(apiBase + '/api/trials').then(function (r) {
    return r.ok ? r.json() : null
  }).then(function (t) {
    if (t && Array.isArray(t.records) && t.records.length && window.PERITONEAL_APP) {
      window.PERITONEAL_APP.state.trialRecords = t.records
      if (t.total) window.PERITONEAL_APP.state.trialSnapshotTotal = t.total
      if (window.PERITONEAL_APP.state.page === 'trials') window.PERITONEAL_APP.render()
    }
  }).catch(function () {})
})()
