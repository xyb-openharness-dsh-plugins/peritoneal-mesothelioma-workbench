# 腹膜间皮瘤（Peritoneal Mesothelioma · 小腹宝 PeriPal）2026 临床试验实采快照

- **病种**：腹膜间皮瘤（Peritoneal Mesothelioma / Malignant Peritoneal Mesothelioma，ICD-10: C45.1）
- **快照日期**：2026-11-24
- **抓取时间（UTC）**：2026-11-24T03:58:05.586Z
- **数据来源**：ClinicalTrials.gov API v2（`https://clinicaltrials.gov/api/v2/studies`）
- **采集脚本**：`scripts/fetch-peritoneal-trials-2026.mjs`
- **去重后总记录数**：91 条
- **标题/适应症直接含腹膜间皮瘤关键词**：67 条
- **干预性试验（INTERVENTIONAL）**：74 条
- **登记状态为 RECRUITING（招募中，未核实）**：18 条
- **含中国/港澳台研究中心**：6 条

## 检索词与通道终态
- `peritoneal mesothelioma`：SUCCESS（抓取 78 / API totalCount=78）
- `malignant peritoneal mesothelioma`：SUCCESS（抓取 66 / API totalCount=66）
- `diffuse malignant peritoneal mesothelioma`：SUCCESS（抓取 5 / API totalCount=5）
- `mesothelioma + peritoneal`：SUCCESS（抓取 91 / API totalCount=91）

## 四件套文件
1. `manifest.json`：快照元数据与 SHA-256 校验
2. `trials.jsonl`：标准 12 字段 JSONL（91 行）
3. `trials.sqlite`：结构化 SQLite 数据库（`trials` 表 91 行、`trial_details` 表 91 行、`source_statuses` 表 4 行）
4. `SUMMARY.md`：本说明文档

## 口径声明
- 登记状态 ≠ 有效 ≠ 安全 ≠ 可入组；快照随时间过期，实际入组资格以研究中心与主诊医生核实为准
- 当前快照直接采自 ClinicalTrials.gov API v2 公开登记接口；ChiCTR/CDE 离线语料未覆盖腹膜间皮瘤，如需国内中心补充需现场联网核验官方登记库
