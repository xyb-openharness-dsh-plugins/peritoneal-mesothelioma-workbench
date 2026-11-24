# 强约束开发需求清单（DEV-REQUIREMENTS-2026-11-24）· 小腹宝 PeriPal

- **日期**：`2026-11-24`
- **诚实基线**：0 患者访谈 · 0 临床审核
- **适用仓库**：`/Users/qinxiaoqiang/Downloads/peritoneal-mesothelioma-workbench`

> 每条硬约束均对应可执行的验证命令或实渲截图证据，确保 `npm run audit` 逐项核验通过。

| 约束编号 | 硬约束内容 | 验证命令 / 截图证据 | 状态 |
|---|---|---|---|
| `HC-01` | **前端语法门禁第一项**：`package.json` 的 `check` 脚本第一项为 `node scripts/check-frontend-syntax.mjs .`，同时包含 `scripts/check-claim-guard.mjs` | `npm run check`（`check-frontend-syntax.mjs .` exit 0） | 已验证 |
| `HC-02` | **DSH 原生会话直挂**：`src/client.js` 直接渲染 `conversation`（严禁 `h(conversation)`） | `node scripts/check-agent-pane-contract.mjs .`（exit 0） | 已验证 |
| `HC-03` | **9 大一级菜单 × 26 条叶子路由 + 250px 侧栏 + 0 溢出**：A/B 双档案唯一源 + 新建档案 | `node scripts/probe-peritoneal-m2.mjs` 与 `docs/shots/v0.1/` 截图 | 已验证 |
| `HC-04` | **4 组 8 项 194px 定高 3D 翻转指标卡 + 一图秀**：`CA125`, `SMRP`, `ABD_CIRC`, `WEIGHT`, `ALB`, `HB`, `EGFR`, `BLOATING_DISTRESS`（离散节点不连线） | `node scripts/probe-peritoneal-m2.mjs` 与 `docs/shots/v0.1/` 截图 | 已验证 |
| `HC-05` | **治疗历程双按钮 + 专科弹窗落库 SQLite**：页面顶部与底部均含 `data-action="add-treatment"`（「＋ 记录新治疗事件」）及 `<dialog id="dialog">` | `node scripts/probe-peritoneal-m2.mjs` 与 `npm test` | 已验证 |
| `HC-06` | **临床试验 91 条快照 + 三要素 + `.tc-score` + 健康人群/预防性疫苗硬性排除**：快照 count/hash 一致，红线规则判 `pct: 0`（「硬性条件不满足」） | `node scripts/check-trial-snapshot.mjs .`（91/91 PASS）+ `test/trial-match.test.mjs` | 已验证 |
| `HC-07` | **防挤压 CSS**：工具栏与 `<select>` / `<input>` 施加 `min-width: 180px` 与 `flex-shrink: 0`，390px 窄屏 0 横向溢出 | `node scripts/probe-peritoneal-m2.mjs`（390px 0 溢出） | 已验证 |
| `HC-08` | **私密三出口隔离 & 0 他病种残留**：`is_private = 1` 在看板摘要、复诊导出、AI 上下文均被过滤；跨仓残留 0 命中 | `node scripts/check-derivative-leftovers.mjs .` + `npm run check` | 已验证 |
| `HC-09` | **疾病概要 36 号四段整页视图 & 0 访谈诚实声明**：`definition → evidence → landscape → trend`，固定出口原话完整 | `node scripts/probe-disease-primer.mjs`（10/10 PASS）+ `node scripts/probe-page-view.mjs`（13/13 PASS） | 已验证 |
