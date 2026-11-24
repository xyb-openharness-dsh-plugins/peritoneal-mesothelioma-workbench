# 小腹宝 PeriPal · 腹膜间皮瘤工作台

面向腹膜间皮瘤（Peritoneal Mesothelioma · 小腹宝 PeriPal · NCCN #41）患者与照护者的本机优先工作台：上皮样/双相型/肉瘤样病理与 BAP1 状态、PCI 13 分区评分与 CC-0/1/2/3 细胞减灭完整度、CRS+HIPEC 腹腔热灌注化疗记录、CA125/SMRP/腹围/体重 4 组 8 项指标与一图秀、腹水引流与私密三出口隔离。

## 疾病概要

### 1. 定义

腹膜间皮瘤（Peritoneal Mesothelioma · ICD-10: C45.1 · NCCN #41）是原发于腹膜壁层与脏层间皮细胞的罕见恶性肿瘤，组织学主要分为上皮样型（Epithelioid）、双相型（Biphasic）和肉瘤样型（Sarcomatoid），常结合 BAP1/MTAP 状态、Sugarbaker 13 分区腹膜癌指数（PCI 0–39）及细胞减灭完整度（CC-0/1/2/3）进行临床记录。

### 2. 医学资料规范和指南情况

本工作台对照 NCCN #41 腹膜间皮瘤指南官方入口、PSOGI/EURACAN 弥漫性恶性腹膜间皮瘤共识、CTCAE v5.0 客观阈值标准及 ClinicalTrials.gov API v2 公开登记快照整理字段结构（当前 0 患者访谈 · 0 临床审核），仅客观回顾，不做诊断、不分期推算、不推荐用药，解读归医生。

### 3. 目前治疗全景概要

覆盖可切除患者的 CRS+HIPEC（记录灌注温度、时长与药物）、不可切除或术后患者的培美曲塞联合顺铂/卡铂与双免方案、腹水穿刺引流及营养白蛋白支持；所有治疗事件真实落库本机 SQLite 并映射至一图秀泳道。

### 4. 发展趋势

截至 2026-11-24 从 ClinicalTrials.gov API v2 实采去重共 91 项腹膜间皮瘤相关研究（含免疫联合、间皮素靶向/CAR-T 及 CRS+HIPEC/PIPAC 探索）；登记状态一律标为「未核实」，并硬性排除健康人群与预防性疫苗试验。

## 界面实渲截图（v0.1 · 1280×860 @2x）

| 场景 | 截图 |
| --- | --- |
| 1. 档案 A 看板（陈志远 · 待行 CRS+HIPEC） | ![档案 A 看板](docs/shots/v0.1/01-dashboard-profile-a.png) |
| 2. 档案 B 病情一图秀（林素梅 · 曲线 + 泳道 + 离散节点） | ![病情一图秀](docs/shots/v0.1/02-onechart-profile-b.png) |
| 3. 检查与指标 4 组 8 项 194px 3D 翻转卡 | ![3D 翻转指标卡](docs/shots/v0.1/03-metrics-flip-cards.png) |
| 4. 治疗历程 CRS+HIPEC 手术与 CC 评分 | ![CRS+HIPEC 手术](docs/shots/v0.1/04-treatment-crs-hipec.png) |
| 5. 记录新治疗事件弹窗（SQLite 持久化） | ![治疗事件录入弹窗](docs/shots/v0.1/05-treatment-dialog.png) |
| 6. 腹水穿刺与引流专护日志 | ![腹水引流日志](docs/shots/v0.1/06-care-ascites.png) |
| 7. 临床试验三要素与 35 号评分方块 | ![临床试验匹配](docs/shots/v0.1/07-trials-match.png) |
| 8. 私密记录强隔离区 | ![私密记录区](docs/shots/v0.1/08-visits-private.png) |
| 9. 疾病概要整页视图（36 号规范） | ![疾病概要](docs/shots/v0.1/09-disease-primer.png) |
| 10. 390px 窄屏响应式 0 横向溢出 | ![390px 窄屏](docs/shots/v0.1/10-mobile-390px.png) |

## 开发顺序

先共创SPEC和候选数据关系，再交付HTML交互工作台；由用户确认对应版本/模块后，复核SCHEMA/API并实现生产功能。确认记录见docs/PROTOTYPE-REVIEW.md；模型不依赖前端Tab/流程。模板骨架不是业务已确认。

## 当前能力

- 一个 DSH 工作台注册、认证的健康接口、版本展示与标准/大字切换。
- 已明确选择布局：business-first。business-first 使用 customFrame；模板不创建会话或复制聊天。需要 AI 协助时按官方合同接入原生 conversation 和会话管理。
- 无业务数据库、无演示患者、无真实密钥；所有业务页按确认 spec 逐项实现。

## 开发与本地验收

需要 Node.js 22+、Git、包管理器和可用 DSH Desktop；采用 SQLite 时另核验 node:sqlite 版本条件。宿主 peers 的范围仅是模板基线，请与目标 Desktop 实际依赖核对。

```bash
npm install
npm run check
npm run pack:check
npm pack
```

`npm run check` 只保证"能装"（语法 + 装包合同），第一天就该是绿的。`npm run audit` 管"还是不是家族里的一员"：版本三处一致、`lib/layout.js` 面板参数单一来源、检查链完整、文档与密钥卫生，**只看代码与文件，不看文档自述**。新项目刚生成时 audit 必然有 fail，那是待办清单；交付/发布前必须清零，存在 fail 不得发布（`npm run release:check` 一次跑完两者）。

跑的时间点：**每次改完**跑 `check`；**G2 原型确认后、写业务代码前**先跑一次 `audit`（这时缺的多是 `lib/layout.js`、`VERSION` 这类结构，越早补越便宜）；**交付/装机前**必须跑 `release:check`；**发布或投稿前**把 `npm run audit --json` 的 `xx/xx 通过 · N 失败 · M 待人工` 抄进 `docs/RELEASE.md` 的「家族一致性」一行。`✗` 是结构缺口（补齐，或在 `docs/DEV-REQUIREMENTS-<日期>.md` 写明偏离理由并由用户确认），`!` 是需人工判断的项（逐条给「已人工确认 / 确实没有」）。

`npm install` 可能按 npm 策略解析 peer；勿为消警告重复打包宿主 runtime。客户端本身是单文件；引入 TS/组件库后需添加构建步骤并保留单文件导出。

本地安装入口以当前 Desktop/CLI 帮助为准。安装后按 [docs/06-VALIDATION-AND-RELEASE.md](docs/06-VALIDATION-AND-RELEASE.md) 与官方自测完成真实 UI 验收，并填写 [docs/ACCEPTANCE.md](docs/ACCEPTANCE.md)。静态检查不代表已加载。

Logo 来源与使用限制见 assets/README.md。许可证、作者、仓库/发布策略由本项目维护者确认后填写；模板默认为 private/UNLICENSED。

感谢小x宝社区、DataElement 社区，以及 sam / hhx / 繁华的 ❤️ 贡献。

初始化来源记录见 `.dsh-wb-starter.json`。更新社区脚手架不会覆盖本项目；需要升级时先用相同确认配置在临时目录生成，再审阅差异。CLI 用法见 [docs/CLI-GIT.md](docs/CLI-GIT.md)。

## HTML先行与数据演进

业务开发前先交付HTML交互工作台原型、实际预览并由用户确认版本/hash和范围。数据设计先区分领域事实、流程状态和页面读模型，走查前端/流程变化、兼容与迁移；原型对象不直接作为表。见[规范](docs/14-HTML-AND-DATA-CONTRACT.md)。
