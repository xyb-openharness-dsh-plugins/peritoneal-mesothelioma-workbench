# 开发计划（DEV-PLAN）· 小腹宝 PeriPal

- **目标版本**：`0.1.0`
- **诚实基线**：0 患者访谈 · 0 临床审核
- **多智能体分工**：
  - **M0–M1 & M4 试验库（`pm-analyst`，已完成）**：
    1. 撰写 `scripts/fetch-peritoneal-trials-2026.mjs` 并从 ClinicalTrials.gov API v2 实采腹膜间皮瘤临床试验快照，产出 `research/peritoneal/` 四件套（`manifest.json`, `trials.jsonl`, `trials.sqlite`, `SUMMARY.md`）与 `research/trials-snapshot.json`，去重总计 **91 条**（直接含腹膜间皮瘤关键词 67 条、干预性 74 条、招募中 18 条、含中国中心 6 条），并通过 `check-trial-snapshot.mjs` 一致性校验。
    2. 补全 9 份本病种原创文档（`SPEC.md`, `DEV-REQUIREMENTS.md`, `DIFF-MATRIX.md`, `PATIENT-FLOW.md`, `SCENARIOS.md`, `USER-RESEARCH.md`, `INTERACTION-DESIGN.md`, `CLINICAL-DATA.md`, `DEV-PLAN.md`），0 他病种残留词，显式标注 0 患者访谈/0 临床审核。
  - **M2–M6（`pm-builder`，下一棒）**：
    1. 参考 `vulvar-cancer-workbench` 最新结构完成全量病种语义移植与重写：9 大一级菜单 × 26 条叶子路由、250px 侧栏、A/B 双档案 + 新建档案、4 组 8 项 194px 3D 翻转卡、病情一图秀、治疗历程双 `data-action="add-treatment"` 按钮与 `<dialog id="dialog">` 落库 SQLite。
    2. 配置 `check-frontend-syntax.mjs` 第一门禁与 `check-claim-guard.mjs`，`src/client.js` 原生 `conversation` 直挂，防挤压 CSS（`min-width: 180px; flex-shrink: 0`）。
    3. 接入 91 条试验快照，实现三要素 + `.tc-score` 评分方块 + 健康人群/预防性疫苗硬性排除（`pct: 0`）及 `test/trial-match.test.mjs`。
    4. 跑通全量单测与门禁，生成 `docs/shots/v0.1/` 10 张实渲截图并写入 `README.md`，打包 `xyb-community-peritoneal-mesothelioma-workbench-0.1.0.tgz`。
  - **M7（`pm-auditor`，独立只读验收）**：
    - 逐项实测 `npm run check`、`npm run audit`、`dsh-wb-cli.mjs audit .`、三套无头浏览器探针、跨仓底本残留 grep 检查与 `tar -tzf *.tgz` 验收。
