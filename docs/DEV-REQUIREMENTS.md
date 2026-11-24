# 开发需求规格（DEV-REQUIREMENTS）· 小腹宝 PeriPal

> **诚实声明（0 访谈 · 0 临床审核）**：本需求文档基于腹膜间皮瘤临床路径文献调研与工作台工程基线编写，尚未经过患者访谈与专科医师审核。

## 1. 硬性工程门禁与架构约束

1. **前端语法门禁**：`package.json` 的 `check` 脚本第一项必须为 `node scripts/check-frontend-syntax.mjs .`，同时包含 `scripts/check-claim-guard.mjs` 等全套门禁。
2. **DSH 原生会话直挂**：`src/client.js` 必须直接渲染 `conversation`（禁止 `h(conversation)` 包装），确保顶栏 AI 对话按钮无报错。
3. **零他病种残留**：严禁出现任何其他病种（如妇科肿瘤、眼部肿瘤、非腹膜来源肿瘤等）的误用词、分期体系或跨仓底本残留词。
4. **防挤压 CSS 约束**：工具栏与 `<select>` / `<input>` 必须施加 `min-width: 180px` 与 `flex-shrink: 0`，保证 390px 移动端及窄屏下 0 横向溢出。

## 2. 核心业务功能需求

| 编号 | 模块 | 需求描述 | 验收标准 |
|---|---|---|---|
| `FR-01` | 双档案与新建 | 内置 A（初诊待行 CRS+HIPEC）、B（术后随访与全身治疗）唯一源演示档案，支持「＋ 新建档案」写入 SQLite | 切换与新建后全页指标、病理、治疗记录同步刷新 |
| `FR-02` | 4 组 8 项指标卡 | `CA125`, `SMRP`, `ABD_CIRC`, `WEIGHT`, `ALB`, `HB`, `EGFR`, `BLOATING_DISTRESS`；194px 定高 3D 翻转卡 | 正面展示最新值与趋势，背面展示参考口径/CTCAE 分级/测量协议 |
| `FR-03` | 病情一图秀 | 归一化多指标曲线 + `BLOATING_DISTRESS` 离散节点不连线 + 治疗泳道联动 | 无跨轴误读，治疗事件与指标节点时间对齐 |
| `FR-04` | 治疗事件落库 | 治疗历程页顶部与底部均有 `data-action="add-treatment"`（「＋ 记录新治疗事件」），弹窗 `<dialog id="dialog">` 支持 CRS+HIPEC（温度/时长/药物）、全身化疗/免疫、腹水引流 | 提交后真实写入 SQLite 并立即重绘列表与泳道 |
| `FR-05` | 临床试验四段链路 | 读取 91 条 `research/peritoneal/` 快照，提供三要素建档、关键词/状态/阶段/地区检索、`.tc-score` 评分方块与收藏 | 健康人群/预防性疫苗红线判 `pct: 0`（「硬性条件不满足」），写入 `test/trial-match.test.mjs` |
| `FR-06` | 私密三出口隔离 | 标记 `is_private = 1` 的记录不进入看板摘要、复诊导出文档与 AI 对话上下文 | 界面显示「已隔离 N 条私密记录」且三个出口均不可见 |
| `FR-07` | 疾病概要整页 | 四段顺序 `definition → evidence → landscape → trend`，`trend` 写明 91 条快照规模 | 固定出口原话完整呈现 |
