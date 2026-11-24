/* 腹膜间皮瘤（Peritoneal Mesothelioma · 小腹宝 PeriPal · NCCN #41）规范化数据模型（schema.sql / 0001_initial）
 *
 * 家族四条契约：
 *   1. 看法恒不为结论（viewpoints 只是患者/照护者视角记录，无 is_conclusion 列）；
 *   2. 显式 null ≠ 0：未知日期、缺失测量值一律 NULL，不用空串或 0 冒充；
 *   3. 更正只新增版本，不覆盖（事实表带 ver 与 superseded_by，历史行保留）；
 *   4. 事实四层不合并（原始文件 / 导入候选 / 核对事实 / 指标观测分表存放）。
 *
 * 腹膜间皮瘤数据层红线（0 判读列）：
 *   A. 全库不设 diagnosis / risk_level / activity_score / grade / stage / staging /
 *      line_of_treatment / efficacy / response_status / mrd / relapse_score /
 *      severity_grade / day_index / prognosis / eligible / suitability 等判读列；
 *   B. 病理亚型（上皮样/双相/肉瘤样）与 BAP1/MTAP/PCI 仅在 peritoneal_pathology 原文照录，严禁系统推算；
 *   C. CRS+HIPEC 术中 PCI（0-39）与 CC-0/1/2/3 细胞减灭完整度、灌注温度/时长仅存客观数值与原话；
 *   D. 临床试验匹配仅存核对项数（matched_count / checked_count / unknown_count），pct 读时计算；
 *   E. 私密记录三出口隔离：所有含隐私敏感风险的表均设 is_private（feelings_logs 缺省为 1），
 *      读模型看板摘要 / 复诊导出 / AI 上下文三出口共用同一 filterPublicRecords() 强制排除 is_private=1。
 */

PRAGMA foreign_keys = ON;

/* ---------- 一、档案与页面目录（4） ---------- */

CREATE TABLE IF NOT EXISTS subjects (
  profile_key   TEXT PRIMARY KEY,
  name          TEXT NOT NULL,
  age_years     INTEGER,
  meta          TEXT,            -- 侧栏第二行（如 上皮样腹膜间皮瘤 · 待行 CRS+HIPEC）
  headline      TEXT,            -- 看板顶部客观事实摘要
  anchor_date   TEXT,            -- 手术/末次灌注状态卡计算锚点（YYYY-MM-DD，无则 NULL）
  anchor_label  TEXT,            -- 如「CRS+HIPEC 手术日」「末次腹水引流日」
  action_plan   TEXT,            -- 医生行动计划【原话照录】，界面不生成；无则 NULL
  dash_keys     TEXT,            -- JSON 数组：看板快捷卡键序
  created_on    TEXT,
  is_demo       INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS section_titles (
  profile_key TEXT NOT NULL REFERENCES subjects(profile_key),
  key         TEXT NOT NULL,
  title       TEXT NOT NULL,
  ord         INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (profile_key, key)
);

CREATE TABLE IF NOT EXISTS metric_defs (
  key           TEXT PRIMARY KEY,
  title         TEXT NOT NULL,
  category      TEXT NOT NULL,   -- tumor_markers / ascites_nutrition_anthro / organ_nutrition / renal_symptom
  unit          TEXT NOT NULL,
  decimals      INTEGER NOT NULL DEFAULT 1,
  chart_mode    TEXT NOT NULL DEFAULT 'curve', -- curve（数值平滑曲线） / discrete_node（分类自评只画节点不连线）
  change_mode   TEXT NOT NULL DEFAULT 'pct',   -- pct（检验类百分比） / abs（腹围体重与评分绝对差值）
  color         TEXT NOT NULL,
  ctcae_term    TEXT,            -- 关联 CTCAE v5.0 条目（如 贫血 / 低白蛋白血症 / 肾功能评估），无则 NULL
  note          TEXT,
  ord           INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS metric_group_titles (
  profile_key TEXT NOT NULL REFERENCES subjects(profile_key),
  category    TEXT NOT NULL,
  title       TEXT NOT NULL,
  ord         INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (profile_key, category)
);

/* ---------- 二、核心化验与监测指标（1） ---------- */

CREATE TABLE IF NOT EXISTS lab_results (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  metric_key    TEXT NOT NULL REFERENCES metric_defs(key),
  measured_on   TEXT,            -- YYYY-MM-DD，未知则 NULL
  care_phase    TEXT,            -- 术前评估期 / 围术期 / 全身治疗期 / 随访期（仅分轨标签，非病期判读）
  value         REAL,
  value_text    TEXT,
  unit          TEXT,
  ref_low       REAL,
  ref_high      REAL,
  method        TEXT,            -- 化学发光法 / 卷尺脐周测量 / NRS 自评 / CKD-EPI 估算
  org           TEXT,
  report_id     TEXT,
  is_private    INTEGER NOT NULL DEFAULT 0,
  note          TEXT,
  ver           INTEGER NOT NULL DEFAULT 1,
  superseded_by INTEGER
);

/* ---------- 三、腹膜间皮瘤专属临床实体（7） ---------- */

/* 1. 腹膜间皮瘤病理与分子免疫组化（上皮样/双相/肉瘤样 + BAP1/MTAP + PCI 原文） */
CREATE TABLE IF NOT EXISTS peritoneal_pathology (
  id                     INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key            TEXT NOT NULL REFERENCES subjects(profile_key),
  specimen_date          TEXT,
  biopsy_site            TEXT NOT NULL,   -- 如 大网膜活检 / 腹腔镜壁层腹膜多点活检 / CRS 切除标本
  histology_text         TEXT NOT NULL,   -- 上皮样型（epithelioid）/ 双相型（biphasic）/ 肉瘤样型（sarcomatoid）
  subtype_detail         TEXT,            -- 管状乳头状 / 微囊性 / 实体型等原文描述
  bap1_status            TEXT,            -- lost / retained / not_tested
  mtap_cdkn2a_status     TEXT,            -- lost / retained / not_tested
  calretinin_wt1_ihc     TEXT,            -- 免疫组化原文照录（如 Calretinin+, WT-1+, D2-40+, PAX8-）
  ki67_pct               REAL,            -- Ki-67 增殖指数（%）
  asbestos_exposure_text TEXT,            -- 石棉接触史原话（无则「未见明确职业/环境石棉接触史」）
  documented_pci_text    TEXT,            -- 病历原话照录的影像/腹腔镜 PCI 评估，工作台不推算
  pathology_org          TEXT,
  report_ref             TEXT,
  is_private             INTEGER NOT NULL DEFAULT 0,
  ver                    INTEGER NOT NULL DEFAULT 1,
  superseded_by          INTEGER,
  created_on             TEXT
);

/* 2. CRS+HIPEC 手术、术中 PCI 与细胞减灭完整度（CC-0/1/2/3） */
CREATE TABLE IF NOT EXISTS crs_hipec_surgeries (
  id                   INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key          TEXT NOT NULL REFERENCES subjects(profile_key),
  surgery_date         TEXT NOT NULL,
  procedure_name       TEXT NOT NULL,     -- 肿瘤细胞减灭术 + 腹腔热灌注化疗（CRS+HIPEC）/ 腹腔镜探查活检
  pci_score            INTEGER,           -- 术中腹膜癌指数（0-39）
  cc_score             TEXT,              -- CC-0 / CC-1 / CC-2 / CC-3 原话照录
  hipec_regimen        TEXT,              -- 热灌注药物方案原话（如 顺铂 75mg/m2 + 多柔比星 15mg/m2）
  hipec_temp_c         REAL,              -- 灌注液温度（℃）
  hipec_duration_min   INTEGER,           -- 灌注持续时间（分钟）
  resected_organs_text TEXT,              -- 腹膜剥脱与受累脏器切除范围原文
  surgeon_org          TEXT,
  note                 TEXT,
  is_private           INTEGER NOT NULL DEFAULT 0,
  ver                  INTEGER NOT NULL DEFAULT 1,
  superseded_by        INTEGER,
  created_on           TEXT
);

/* 3. 治疗历程（CRS+HIPEC / 全身培美曲塞铂类 / 双免 / 腹水引流，对应一图秀治疗泳道） */
CREATE TABLE IF NOT EXISTS treatment_courses (
  id                 INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key        TEXT NOT NULL REFERENCES subjects(profile_key),
  course_kind        TEXT NOT NULL,     -- crs_hipec / systemic_chemo / immuno / ascites_drainage / maintenance
  title              TEXT NOT NULL,     -- 简短标签（用于一图秀泳道）
  regimen_text       TEXT,              -- 完整方案原话
  start_date         TEXT NOT NULL,
  end_date           TEXT,              -- NULL 表示进行中
  hipec_temp_c       REAL,              -- HIPEC 温度（℃）
  hipec_duration_min INTEGER,           -- HIPEC 时长（分钟）
  hipec_drugs        TEXT,              -- HIPEC 灌注药物
  cycle_no           TEXT,              -- 周期次序说明（如 第 1-4 周期）
  status_text        TEXT,              -- 已完成 / 进行中 / 计划中
  org                TEXT,
  note               TEXT,
  is_private         INTEGER NOT NULL DEFAULT 0,
  ver                INTEGER NOT NULL DEFAULT 1,
  superseded_by      INTEGER,
  created_on         TEXT
);

/* 4. 腹围与体重对称监测 */
CREATE TABLE IF NOT EXISTS circumference_weight_logs (
  id                INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key       TEXT NOT NULL REFERENCES subjects(profile_key),
  measured_on       TEXT NOT NULL,
  posture_protocol  TEXT NOT NULL, -- 晨起空腹平卧脐周卷尺测量
  measurer          TEXT,          -- 本人 / 家属 / 护士
  abd_circ_cm       REAL NOT NULL, -- 脐周腹围（cm）
  weight_kg         REAL NOT NULL, -- 晨起空腹体重（kg）
  edema_note        TEXT,          -- 双下肢或腹壁水肿客观观察
  bloating_nrs      INTEGER,       -- 腹胀自评（0-10，NULL 未记录）
  note              TEXT,
  is_private        INTEGER NOT NULL DEFAULT 0,
  ver               INTEGER NOT NULL DEFAULT 1,
  superseded_by     INTEGER
);

/* 5. 腹水穿刺与引流日志 */
CREATE TABLE IF NOT EXISTS ascites_drainage_logs (
  id                       INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key              TEXT NOT NULL REFERENCES subjects(profile_key),
  logged_on                TEXT NOT NULL,
  procedure_kind           TEXT NOT NULL, -- 腹腔穿刺放液 / 腹腔置管引流 / 腹腔内给药
  volume_ml                INTEGER,       -- 引流量（mL）
  fluid_appearance         TEXT,          -- 淡黄色清亮 / 血性 / 乳糜样
  albumin_supplement_text  TEXT,          -- 同步白蛋白输注记录
  symptom_relief_text      TEXT,          -- 腹胀/呼吸困难缓解客观记录
  org                      TEXT,
  note                     TEXT,
  is_private               INTEGER NOT NULL DEFAULT 0,
  ver                      INTEGER NOT NULL DEFAULT 1,
  superseded_by            INTEGER
);

/* 6. 营养支持与白蛋白管理日志 */
CREATE TABLE IF NOT EXISTS nutrition_support_logs (
  id                   INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key          TEXT NOT NULL REFERENCES subjects(profile_key),
  logged_on            TEXT NOT NULL,
  support_mode         TEXT NOT NULL, -- 高蛋白饮食 / 口服营养补充 ONS / 肠外营养 / 静脉人血白蛋白
  protein_intake_text  TEXT,
  appetite_nrs         INTEGER,       -- 0-10 食欲自评
  gi_tolerance_text    TEXT,          -- 恶心/早饱/腹泻/便秘客观记录
  adherence_note       TEXT,
  is_private           INTEGER NOT NULL DEFAULT 0,
  ver                  INTEGER NOT NULL DEFAULT 1,
  superseded_by        INTEGER
);

/* 7. 腹胀疼痛与体能症状自评日志 */
CREATE TABLE IF NOT EXISTS symptom_burdens_logs (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key    TEXT NOT NULL REFERENCES subjects(profile_key),
  logged_on      TEXT NOT NULL,
  bloating_nrs   INTEGER,       -- 腹胀 NRS（0-10）
  pain_nrs       INTEGER,       -- 腹痛 NRS（0-10）
  dyspnea_nrs    INTEGER,       -- 气促/平卧困难 NRS（0-10）
  ecog_text      TEXT,          -- 日常活动能力自述原话
  care_measure   TEXT,
  documented_by  TEXT,
  note           TEXT,
  is_private     INTEGER NOT NULL DEFAULT 0,
  ver            INTEGER NOT NULL DEFAULT 1,
  superseded_by  INTEGER
);

/* ---------- 四、私密感受、复诊准备与临床试验（4） ---------- */

CREATE TABLE IF NOT EXISTS feelings_logs (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  kind          TEXT NOT NULL,   -- feel / body_image / treatment_anxiety / family
  noted_on      TEXT NOT NULL,
  topic         TEXT,
  body          TEXT NOT NULL,
  author        TEXT,            -- 本人 / 家属
  is_private    INTEGER NOT NULL DEFAULT 1,
  ver           INTEGER NOT NULL DEFAULT 1,
  superseded_by INTEGER
);

CREATE TABLE IF NOT EXISTS visit_prep_items (
  id                  INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key         TEXT NOT NULL REFERENCES subjects(profile_key),
  item_kind           TEXT NOT NULL, -- question / checklist / reminder
  content             TEXT NOT NULL,
  source_ref          TEXT,
  selected_for_export INTEGER NOT NULL DEFAULT 1,
  added_on            TEXT,
  answered_on         TEXT,
  is_private          INTEGER NOT NULL DEFAULT 0,
  ver                 INTEGER NOT NULL DEFAULT 1,
  superseded_by       INTEGER
);

CREATE TABLE IF NOT EXISTS trials_matches (
  id                INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key       TEXT NOT NULL REFERENCES subjects(profile_key),
  nct_id            TEXT NOT NULL,
  record_id         TEXT NOT NULL,
  snapshot_date     TEXT NOT NULL,
  tier_label        TEXT NOT NULL, -- 字段都对得上 / 部分对得上 / 需补充信息 / 硬性条件不满足
  matched_count     INTEGER NOT NULL DEFAULT 0,
  checked_count     INTEGER NOT NULL DEFAULT 0,
  unknown_count     INTEGER NOT NULL DEFAULT 0,
  evidence_json     TEXT,
  status_note       TEXT NOT NULL DEFAULT '登记状态，未核实',
  is_saved          INTEGER NOT NULL DEFAULT 0,
  user_track_state  TEXT,
  saved_on          TEXT,
  note              TEXT,
  UNIQUE (profile_key, nct_id)
);

CREATE TABLE IF NOT EXISTS viewpoints (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  scope         TEXT,
  body          TEXT NOT NULL,
  author        TEXT,
  is_private    INTEGER NOT NULL DEFAULT 0,
  ver           INTEGER NOT NULL DEFAULT 1,
  superseded_by INTEGER
);

/* ---------- 五、资料档案、用药、医院与导入闭环（8） ---------- */

CREATE TABLE IF NOT EXISTS reports (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  report_key    TEXT,
  title         TEXT NOT NULL,
  kind          TEXT,            -- 病理报告 / CRS+HIPEC手术记录 / 腹水细胞学 / 肿瘤标志物生化 / 腹盆增强CT
  reported_on   TEXT,
  source_state  TEXT,
  key_finding   TEXT,
  is_private    INTEGER NOT NULL DEFAULT 0,
  ver           INTEGER NOT NULL DEFAULT 1,
  superseded_by INTEGER,
  created_on    TEXT
);

CREATE TABLE IF NOT EXISTS hospitals (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  name          TEXT NOT NULL,
  dept          TEXT,
  contact       TEXT,
  ver           INTEGER NOT NULL DEFAULT 1,
  superseded_by INTEGER,
  created_on    TEXT
);

CREATE TABLE IF NOT EXISTS documents (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  name          TEXT NOT NULL,
  doc_type      TEXT,
  doc_date      TEXT,
  state         TEXT,
  file_path     TEXT,
  is_private    INTEGER NOT NULL DEFAULT 0,
  created_on    TEXT
);

CREATE TABLE IF NOT EXISTS meds (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  name          TEXT NOT NULL,
  schedule_text TEXT,
  since_on      TEXT,
  note          TEXT,
  is_private    INTEGER NOT NULL DEFAULT 0,
  ver           INTEGER NOT NULL DEFAULT 1,
  superseded_by INTEGER
);

CREATE TABLE IF NOT EXISTS profile_facts (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  fact_key      TEXT NOT NULL,
  fact_value    TEXT NOT NULL,
  fact_date     TEXT,
  is_private    INTEGER NOT NULL DEFAULT 0,
  ver           INTEGER NOT NULL DEFAULT 1,
  superseded_by INTEGER,
  UNIQUE (profile_key, fact_key, ver)
);

CREATE TABLE IF NOT EXISTS import_batches (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  imported_on   TEXT,
  source_desc   TEXT,
  status        TEXT
);

CREATE TABLE IF NOT EXISTS import_candidates (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  batch_id      INTEGER NOT NULL REFERENCES import_batches(id),
  target_table  TEXT NOT NULL,
  payload       TEXT NOT NULL,
  in_use        INTEGER NOT NULL DEFAULT 0,
  is_private    INTEGER NOT NULL DEFAULT 0,
  review_note   TEXT
);

CREATE TABLE IF NOT EXISTS import_conflicts (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  batch_id      INTEGER NOT NULL REFERENCES import_batches(id),
  candidate_id  INTEGER REFERENCES import_candidates(id),
  conflict_kind TEXT,
  detail        TEXT,
  resolved_on   TEXT
);

CREATE TABLE IF NOT EXISTS app_setting (
  key        TEXT PRIMARY KEY,
  value      TEXT,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

/* ---------- 六、查询索引 ---------- */

CREATE INDEX IF NOT EXISTS idx_lab_profile_metric ON lab_results(profile_key, metric_key, measured_on);
CREATE INDEX IF NOT EXISTS idx_pathology_profile ON peritoneal_pathology(profile_key, specimen_date);
CREATE INDEX IF NOT EXISTS idx_surgery_profile ON crs_hipec_surgeries(profile_key, surgery_date);
CREATE INDEX IF NOT EXISTS idx_treatments_profile ON treatment_courses(profile_key, start_date);
CREATE INDEX IF NOT EXISTS idx_circ_weight_profile ON circumference_weight_logs(profile_key, measured_on);
CREATE INDEX IF NOT EXISTS idx_ascites_profile ON ascites_drainage_logs(profile_key, logged_on);
CREATE INDEX IF NOT EXISTS idx_nutrition_profile ON nutrition_support_logs(profile_key, logged_on);
CREATE INDEX IF NOT EXISTS idx_symptom_profile ON symptom_burdens_logs(profile_key, logged_on);
CREATE INDEX IF NOT EXISTS idx_feelings_profile ON feelings_logs(profile_key, noted_on, is_private);
CREATE INDEX IF NOT EXISTS idx_visits_profile ON visit_prep_items(profile_key, added_on);
CREATE INDEX IF NOT EXISTS idx_trials_profile ON trials_matches(profile_key, is_saved);
