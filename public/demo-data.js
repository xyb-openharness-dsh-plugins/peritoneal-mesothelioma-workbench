/* 小腹宝 PeriPal · 腹膜间皮瘤（Peritoneal Mesothelioma · NCCN #41）演示数据（唯一源）
 * 所有人物、病历编号、机构与数值均为虚构合成示例（0 患者访谈 · 0 临床审核）。
 * A 档案（陈志远）：刚确诊上皮样腹膜间皮瘤，待行 CRS+HIPEC；
 * B 档案（林素梅）：CRS+HIPEC 术后（PCI 14 / CC-0）长期随访与全身培美曲塞+卡铂治疗。
 */
;(function (global) {
  'use strict'

  var METRIC_GROUPS = [
    { key: 'tumor_markers', title: '肿瘤标志物', ord: 0 },
    { key: 'ascites_nutrition_anthro', title: '腹围与体重', ord: 1 },
    { key: 'organ_nutrition', title: '营养与器官功能', ord: 2 },
    { key: 'renal_symptom', title: '肾功能与腹胀自评', ord: 3 }
  ]

  var METRIC_DEFS = [
    {
      key: 'CA125',
      title: '血清 CA125',
      shortTitle: 'CA125',
      category: 'tumor_markers',
      catTitle: '肿瘤标志物',
      unit: 'U/mL',
      decimals: 1,
      chartMode: 'curve',
      changeMode: 'pct',
      color: '#0e7490',
      ctcaeTerm: null,
      refNote: '常规参考上限常为 35 U/mL；腹膜间皮瘤部分患者升高，需结合自身基线动态对照（解读归医生）'
    },
    {
      key: 'SMRP',
      title: '可溶性间皮素相关肽（SMRP）',
      shortTitle: 'SMRP',
      category: 'tumor_markers',
      catTitle: '肿瘤标志物',
      unit: 'nmol/L',
      decimals: 2,
      chartMode: 'curve',
      changeMode: 'pct',
      color: '#0284c7',
      ctcaeTerm: null,
      refNote: '常用参考上限 1.50–2.00 nmol/L（视试剂盒而异）；上皮样亚型部分升高，阴性不排除'
    },
    {
      key: 'ABD_CIRC',
      title: '脐周腹围',
      shortTitle: '脐周腹围',
      category: 'ascites_nutrition_anthro',
      catTitle: '腹围与体重',
      unit: 'cm',
      decimals: 1,
      chartMode: 'curve',
      changeMode: 'abs',
      color: '#d97706',
      ctcaeTerm: null,
      refNote: '建议晨起空腹平卧同一卷尺测量脐周；连续增加提示需关注腹水变化'
    },
    {
      key: 'WEIGHT',
      title: '晨起空腹体重',
      shortTitle: '体重',
      category: 'ascites_nutrition_anthro',
      catTitle: '腹围与体重',
      unit: 'kg',
      decimals: 1,
      chartMode: 'curve',
      changeMode: 'abs',
      color: '#059669',
      ctcaeTerm: null,
      refNote: '结合腹围同步记录，帮助医生区分「腹水潴留增重」与「营养消耗减重」'
    },
    {
      key: 'ALB',
      title: '血清白蛋白（ALB）',
      shortTitle: '白蛋白',
      category: 'organ_nutrition',
      catTitle: '营养与器官功能',
      unit: 'g/L',
      decimals: 1,
      chartMode: 'curve',
      changeMode: 'pct',
      color: '#7c3aed',
      ctcaeTerm: '低白蛋白血症',
      refNote: '常规参考 40–55 g/L；CTCAE v5.0：G1 <LLN–30 / G2 <30–20 / G3 <20 g/L'
    },
    {
      key: 'HB',
      title: '血红蛋白（Hb）',
      shortTitle: '血红蛋白',
      category: 'organ_nutrition',
      catTitle: '营养与器官功能',
      unit: 'g/L',
      decimals: 0,
      chartMode: 'curve',
      changeMode: 'pct',
      color: '#be123c',
      ctcaeTerm: '贫血',
      refNote: '常规参考 115–150（女）/ 130–175（男）g/L；CTCAE v5.0：G1 <LLN–100 / G2 <100–80 / G3 <80'
    },
    {
      key: 'EGFR',
      title: '估算肾小球滤过率（eGFR）',
      shortTitle: 'eGFR',
      category: 'renal_symptom',
      catTitle: '肾功能与腹胀自评',
      unit: 'mL/min/1.73m²',
      decimals: 0,
      chartMode: 'curve',
      changeMode: 'pct',
      color: '#0f766e',
      ctcaeTerm: '肾功能评估',
      refNote: '顺铂/培美曲塞及 HIPEC 顺铂灌注前关键底线参考（常关注 ≥60 或 ≥45 mL/min）'
    },
    {
      key: 'BLOATING_DISTRESS',
      title: '腹胀/腹痛不适自评',
      shortTitle: '腹胀自评',
      category: 'renal_symptom',
      catTitle: '肾功能与腹胀自评',
      unit: '分',
      decimals: 0,
      chartMode: 'discrete_node',
      changeMode: 'abs',
      color: '#c2410c',
      ctcaeTerm: '腹胀/腹痛',
      refNote: '0–10 NRS 主观自评（0 无不适，10 极重）；一图秀仅画离散节点不连线'
    }
  ]

  var TRIAL_SNAPSHOT_META = {
    snapshotDate: '2026-11-24',
    totalRecords: 91,
    relevantCount: 67,
    recruitingCount: 18,
    interventionalCount: 74,
    chinaSiteCount: 6,
    source: 'ClinicalTrials.gov API v2'
  }

  var TRIAL_SAMPLES = [
    {
      recordId: 'ctgov:NCT05116917',
      nctId: 'NCT05116917',
      title: 'CRS+HIPEC 联合围术期免疫治疗用于可切除腹膜间皮瘤的多中心 II 期研究',
      fullTitle: 'Phase II Study of Perioperative Immunotherapy Combined With CRS and HIPEC in Resectable Malignant Peritoneal Mesothelioma',
      studyType: '干预性（INTERVENTIONAL）',
      rawStudyType: 'INTERVENTIONAL',
      overallStatus: 'RECRUITING',
      phases: ['PHASE2'],
      conditions: ['Peritoneal Mesothelioma', 'Malignant Peritoneal Mesothelioma'],
      interventions: ['CRS+HIPEC (Cisplatin + Doxorubicin)', 'Nivolumab'],
      countries: ['China', 'United States'],
      hasChinaSite: true,
      isPeritonealSpecific: true,
      sourceUrl: 'https://clinicaltrials.gov/study/NCT05116917',
      statusNote: '登记状态，未核实',
      snapshotDate: '2026-11-24'
    },
    {
      recordId: 'ctgov:NCT04577326',
      nctId: 'NCT04577326',
      title: '培美曲塞联合卡铂及抗血管生成/双免方案治疗不可切除恶性腹膜间皮瘤',
      fullTitle: 'Pemetrexed Plus Carboplatin With Immunotherapy in Unresectable Diffuse Malignant Peritoneal Mesothelioma',
      studyType: '干预性（INTERVENTIONAL）',
      rawStudyType: 'INTERVENTIONAL',
      overallStatus: 'RECRUITING',
      phases: ['PHASE2'],
      conditions: ['Diffuse Malignant Peritoneal Mesothelioma'],
      interventions: ['Pemetrexed', 'Carboplatin', 'Ipilimumab', 'Nivolumab'],
      countries: ['United States', 'France'],
      hasChinaSite: false,
      isPeritonealSpecific: true,
      sourceUrl: 'https://clinicaltrials.gov/study/NCT04577326',
      statusNote: '登记状态，未核实',
      snapshotDate: '2026-11-24'
    },
    {
      recordId: 'ctgov:NCT03890122',
      nctId: 'NCT03890122',
      title: '靶向间皮素（Mesothelin）CAR-T 腹腔灌注联合系统治疗复发腹膜间皮瘤',
      fullTitle: 'Intraperitoneal Mesothelin-Targeted CAR-T Cell Therapy for Recurrent Peritoneal Mesothelioma',
      studyType: '干预性（INTERVENTIONAL）',
      rawStudyType: 'INTERVENTIONAL',
      overallStatus: 'ACTIVE_NOT_RECRUITING',
      phases: ['PHASE1', 'PHASE2'],
      conditions: ['Peritoneal Mesothelioma'],
      interventions: ['Anti-Mesothelin CAR-T'],
      countries: ['China'],
      hasChinaSite: true,
      isPeritonealSpecific: true,
      sourceUrl: 'https://clinicaltrials.gov/study/NCT03890122',
      statusNote: '登记状态，未核实',
      snapshotDate: '2026-11-24'
    }
  ]

  var profiles = [
    {
      id: 'p_a',
      isDemo: true,
      name: '陈志远',
      ageYears: 56,
      tag: '上皮样腹膜间皮瘤 · 待行 CRS+HIPEC',
      headline: '2026-11-05 腹腔镜网膜活检确诊上皮样型腹膜间皮瘤（BAP1 缺失），已完成腹水穿刺引流与肾功/心肺评估，MDT 拟于近期行 CRS+HIPEC。',
      anchorDate: '2026-11-05',
      anchorLabel: '病理确诊日',
      actionPlan: '高蛋白饮食与白蛋白支持；术前每日晨起空腹测量脐周腹围与体重；11 月下旬复查 CA125、白蛋白及 eGFR 后由腹膜肿瘤 MDT 确定 CRS+HIPEC 手术排期（原文照录）。',
      pathology: {
        specimenDate: '2026-11-05',
        biopsySite: '腹腔镜下大网膜及右侧壁层腹膜多点活检',
        histologyText: '上皮样型恶性腹膜间皮瘤（Epithelioid）',
        histologyLabel: '上皮样型（Epithelioid）· BAP1 缺失',
        subtypeDetail: '管状乳头状排列为主，局部伴微囊样结构',
        bap1Status: 'lost',
        mtapCdkn2aStatus: 'retained',
        calretininWt1Ihc: 'Calretinin(+), WT-1(+), D2-40(+), CK5/6(+), PAX8(-), Claudin-4(-)',
        ki67Pct: 12,
        asbestosExposureText: '自述年轻时曾有 3 年管道保温材料接触史（待进一步核实）',
        documentedPciText: '腹腔镜探查与增强 CT 评估 PCI 约 16 分（大网膜、右膈下及盆腔腹膜受累为主，小肠系膜未见弥漫融合）',
        pathologyOrg: '示例医院病理科',
        reportRef: 'PATH-PM-2026-1105'
      },
      surgery: [],
      treatments: [
        {
          id: 'tr_a1',
          courseKind: 'ascites_drainage',
          title: '腹腔穿刺引流（1800mL）',
          regimenText: '超声引导下腹腔穿刺置管引流淡黄色微浑腹水 1800 mL，同步静脉输注人血白蛋白 20g',
          startDate: '2026-11-02',
          endDate: '2026-11-04',
          hipecTempC: null,
          hipecDurationMin: null,
          hipecDrugs: null,
          cycleNo: '术前对症 1 次',
          statusText: '已完成',
          org: '示例医院腹膜肿瘤外科',
          note: '引流后腹胀明显缓解，腹围由 96.5cm 降至 91.2cm'
        },
        {
          id: 'tr_a2',
          courseKind: 'crs_hipec',
          title: '拟行 CRS+HIPEC（术前准备中）',
          regimenText: 'MDT 讨论拟行肿瘤细胞减灭术 + 腹腔热灌注化疗（拟顺铂+多柔比星方案，待术中 PCI 与 CC 评估确认）',
          startDate: '2026-11-28',
          endDate: null,
          hipecTempC: 41.5,
          hipecDurationMin: 90,
          hipecDrugs: '顺铂 + 多柔比星（拟定）',
          cycleNo: '计划中',
          statusText: '计划中',
          org: '示例医院腹膜肿瘤外科',
          note: '术前重点监测 eGFR 与血清白蛋白'
        }
      ],
      labs: [
        { id: 'la1', metricKey: 'CA125', date: '2026-10-28', carePhase: '术前评估期', value: 186.4, unit: 'U/mL', refLow: 0, refHigh: 35, method: '化学发光法', org: '示例医院检验科', reportId: 'rep_a2', private: false },
        { id: 'la2', metricKey: 'CA125', date: '2026-11-18', carePhase: '术前评估期', value: 162.0, unit: 'U/mL', refLow: 0, refHigh: 35, method: '化学发光法', org: '示例医院检验科', reportId: 'rep_a2', private: false },
        { id: 'la3', metricKey: 'SMRP', date: '2026-11-01', carePhase: '术前评估期', value: 3.45, unit: 'nmol/L', refLow: 0, refHigh: 1.5, method: 'ELISA 法', org: '示例医院检验科', reportId: 'rep_a2', private: false },
        { id: 'la4', metricKey: 'ABD_CIRC', date: '2026-11-01', carePhase: '术前评估期', value: 96.5, unit: 'cm', method: '卷尺脐周测量', org: '本人自录', private: false },
        { id: 'la5', metricKey: 'ABD_CIRC', date: '2026-11-06', carePhase: '术前评估期', value: 91.2, unit: 'cm', method: '卷尺脐周测量', org: '本人自录', private: false },
        { id: 'la6', metricKey: 'ABD_CIRC', date: '2026-11-18', carePhase: '术前评估期', value: 92.0, unit: 'cm', method: '卷尺脐周测量', org: '本人自录', private: false },
        { id: 'la7', metricKey: 'WEIGHT', date: '2026-11-01', carePhase: '术前评估期', value: 68.4, unit: 'kg', method: '晨起空腹电子秤', org: '本人自录', private: false },
        { id: 'la8', metricKey: 'WEIGHT', date: '2026-11-18', carePhase: '术前评估期', value: 66.8, unit: 'kg', method: '晨起空腹电子秤', org: '本人自录', private: false },
        { id: 'la9', metricKey: 'ALB', date: '2026-11-01', carePhase: '术前评估期', value: 33.2, unit: 'g/L', refLow: 40, refHigh: 55, method: '溴甲酚绿法', org: '示例医院检验科', private: false },
        { id: 'la10', metricKey: 'ALB', date: '2026-11-18', carePhase: '术前评估期', value: 36.8, unit: 'g/L', refLow: 40, refHigh: 55, method: '溴甲酚绿法', org: '示例医院检验科', private: false },
        { id: 'la11', metricKey: 'HB', date: '2026-11-01', carePhase: '术前评估期', value: 112, unit: 'g/L', refLow: 130, refHigh: 175, method: '血常规', org: '示例医院检验科', private: false },
        { id: 'la12', metricKey: 'HB', date: '2026-11-18', carePhase: '术前评估期', value: 118, unit: 'g/L', refLow: 130, refHigh: 175, method: '血常规', org: '示例医院检验科', private: false },
        { id: 'la13', metricKey: 'EGFR', date: '2026-11-18', carePhase: '术前评估期', value: 84, unit: 'mL/min/1.73m²', refLow: 60, refHigh: 120, method: 'CKD-EPI 估算', org: '示例医院检验科', private: false },
        { id: 'la14', metricKey: 'BLOATING_DISTRESS', date: '2026-11-01', carePhase: '术前评估期', value: 7, unit: '分', method: 'NRS 0-10 自评', org: '本人自录', private: false },
        { id: 'la15', metricKey: 'BLOATING_DISTRESS', date: '2026-11-18', carePhase: '术前评估期', value: 3, unit: '分', method: 'NRS 0-10 自评', org: '本人自录', private: false }
      ],
      ascitesLogs: [
        {
          id: 'asc_a1',
          loggedOn: '2026-11-02',
          procedureKind: '腹腔穿刺置管引流',
          volumeMl: 1800,
          fluidAppearance: '淡黄色微浑',
          albuminSupplementText: '静脉输注人血白蛋白 20g',
          symptomReliefText: '腹胀 NRS 由 7 分降至 3 分，平卧呼吸顺畅',
          org: '示例医院腹膜肿瘤外科',
          note: '腹水细胞学送检提示见异型间皮细胞团',
          private: false
        }
      ],
      circumferenceLogs: [
        { id: 'cw_a1', measuredOn: '2026-11-01', postureProtocol: '晨起空腹平卧脐周卷尺测量', measurer: '本人自测', abdCircCm: 96.5, weightKg: 68.4, edemaNote: '双踝轻度可凹性水肿', bloatingNrs: 7, note: '引流前基线', private: false },
        { id: 'cw_a2', measuredOn: '2026-11-18', postureProtocol: '晨起空腹平卧脐周卷尺测量', measurer: '本人自测', abdCircCm: 92.0, weightKg: 66.8, edemaNote: '双踝水肿消退', bloatingNrs: 3, note: '营养支持后体重趋稳', private: false }
      ],
      nutritionLogs: [
        { id: 'nut_a1', loggedOn: '2026-11-15', supportMode: '高蛋白饮食 + 口服营养补充 ONS', proteinIntakeText: '每日约 80g 蛋白（乳清蛋白粉 + 鱼蛋奶）', appetiteNrs: 7, giToleranceText: '少食多餐耐受尚可，偶有早饱', adherenceNote: '白蛋白由 33.2 升至 36.8 g/L', private: false }
      ],
      symptomLogs: [
        { id: 'sym_a1', loggedOn: '2026-11-18', bloatingNrs: 3, painNrs: 1, dyspneaNrs: 1, ecogText: '日常散步 20 分钟无明显气促', careMeasure: '少食多餐 + 抬高床头 15 度', documentedBy: '本人记录', note: '', private: false }
      ],
      meds: [
        { id: 'med_a1', name: '螺内酯片', schedule: '20mg 口服 每日1次（按医嘱）', since: '2026-11-03', note: '辅助控制腹水再生', private: false },
        { id: 'med_a2', name: '口服营养补充粉（ONS）', schedule: '每日2次，每次1袋温水冲服', since: '2026-11-06', note: '术前营养预康复', private: false }
      ],
      visitPrep: [
        { id: 'vp_a1', itemKind: 'question', content: '术中若评估达到 CC-0/1，HIPEC 热灌注药物是否采用顺铂联合多柔比星？对当前 eGFR 84 的肾功能要求如何？', sourceRef: '手术与肾功准备', selectedForExport: true, addedOn: '2026-11-19', answered: false, private: false },
        { id: 'vp_a2', itemKind: 'question', content: 'BAP1 核表达缺失是否建议做胚系基因检测及直系亲属遗传咨询？', sourceRef: '病理 BAP1 状态', selectedForExport: true, addedOn: '2026-11-20', answered: false, private: false }
      ],
      feelings: [
        { id: 'feel_a1', kind: 'treatment_anxiety', notedOn: '2026-11-10', topic: '对大手术的担忧', body: '听说 CRS+HIPEC 手术时间很长、可能要剥离很多腹膜甚至切部分肠管，晚上经常睡不着，担心恢复期拖累家人。', author: '本人', private: true },
        { id: 'feel_a2', kind: 'family', notedOn: '2026-11-16', topic: '家庭经济顾虑', body: '还没把全部费用明细告诉年迈的父母，先自己和爱人盘算医保报销比例，不希望进复诊摘要。', author: '本人', private: true }
      ],
      reports: [
        {
          id: 'rep_a1',
          title: '腹腔镜大网膜活检病理及免疫组化报告',
          kind: '病理报告',
          reportedOn: '2026-11-05',
          sourceState: '原件已登记',
          keyFinding: '上皮样型恶性腹膜间皮瘤；Calretinin(+)、WT-1(+)、D2-40(+)、PAX8(-)，BAP1 核表达缺失，Ki-67 约 12%。',
          fullText: '送检大网膜及右侧壁层腹膜灰白灰红组织数块。镜下见肿瘤细胞呈管状乳头状及小巢状排列，细胞立方或扁平，胞质嗜酸。免疫组化：Calretinin(+)、WT-1(+)、D2-40(+)、CK5/6(+)、BAP1(核缺失)、MTAP(保留)、PAX8(-)、Claudin-4(-)、Ki-67(约12%+)。病理提示：上皮样型恶性腹膜间皮瘤。',
          private: false
        },
        {
          id: 'rep_a2',
          title: '术前肿瘤标志物与肝肾功生化检验单',
          kind: '肿瘤标志物生化',
          reportedOn: '2026-11-18',
          sourceState: '原件已登记',
          keyFinding: 'CA125 162.0 U/mL，白蛋白 36.8 g/L，血红蛋白 118 g/L，eGFR 84 mL/min/1.73m²。',
          fullText: 'CA125: 162.0 U/mL（↑）；白蛋白 ALB: 36.8 g/L；血红蛋白 Hb: 118 g/L；eGFR: 84 mL/min/1.73m²。',
          private: false
        }
      ],
      docs: [
        { id: 'doc_a1', name: '2026-11-05_大网膜活检病理报告.pdf', docType: '病理报告', docDate: '2026-11-05', state: '已核对', private: false },
        { id: 'doc_a2', name: '2026-11-18_术前生化与CA125化验单.pdf', docType: '检验报告', docDate: '2026-11-18', state: '已核对', private: false }
      ],
      hospitals: [
        { id: 'h_a1', name: '示例肿瘤医院', dept: '腹膜肿瘤外科 / MDT 中心', contact: '住院部 6 楼东区', ver: 1 }
      ],
      savedTrials: ['NCT05116917']
    },
    {
      id: 'p_b',
      isDemo: true,
      name: '林素梅',
      ageYears: 62,
      tag: 'CRS+HIPEC 术后 · 全身化疗随访期',
      headline: '2025-07-12 行 CRS+HIPEC（术中 PCI 14，达 CC-0 完整减灭，顺铂+多柔比星 41.5℃ 90 分钟）；2026-03 至 2026-06 完成 4 周期培美曲塞+卡铂，目前定期随访。',
      anchorDate: '2025-07-12',
      anchorLabel: 'CRS+HIPEC 手术日',
      actionPlan: '每 3 个月复查腹盆增强 CT、CA125、SMRP、血常规及肝肾功；持续监测晨起空腹腹围与白蛋白，如有持续腹胀或肌酐升高及时门诊沟通（原文照录）。',
      pathology: {
        specimenDate: '2025-07-18',
        biopsySite: 'CRS 全腹膜剥脱 + 大网膜切除标本',
        histologyText: '上皮样型恶性腹膜间皮瘤（Epithelioid）',
        histologyLabel: '上皮样型（Epithelioid）· CRS+HIPEC 术后',
        subtypeDetail: '实体片状伴管状乳头状分化',
        bap1Status: 'lost',
        mtapCdkn2aStatus: 'lost',
        calretininWt1Ihc: 'Calretinin(+), WT-1(+), D2-40(+), BAP1(缺失), MTAP(缺失)',
        ki67Pct: 18,
        asbestosExposureText: '未见明确职业/环境石棉接触史',
        documentedPciText: '术中实测 PCI 14 分；完成大网膜切除、双侧膈腹膜及盆腔腹膜剥脱，达到 CC-0',
        pathologyOrg: '示例医院病理科',
        reportRef: 'PATH-PM-2025-0718'
      },
      surgery: [
        {
          id: 'surg_b1',
          surgeryDate: '2025-07-12',
          procedureName: '肿瘤细胞减灭术 + 腹腔热灌注化疗（CRS+HIPEC）',
          pciScore: 14,
          ccScore: 'CC-0',
          hipecRegimen: '顺铂 75mg/m² + 多柔比星 15mg/m²',
          hipecTempC: 41.5,
          hipecDurationMin: 90,
          resectedOrgansText: '全大网膜切除 + 双侧壁层腹膜及盆腔腹膜剥脱 + 阑尾切除',
          surgeonOrg: '示例肿瘤医院腹膜肿瘤外科',
          note: '术中出血 450mL，未行肠造口，术后恢复平稳'
        }
      ],
      treatments: [
        {
          id: 'tr_b1',
          courseKind: 'crs_hipec',
          title: 'CRS+HIPEC（PCI 14 · CC-0）',
          regimenText: '肿瘤细胞减灭术（CC-0）+ 顺铂+多柔比星 41.5℃ 腹腔热灌注 90 分钟',
          startDate: '2025-07-12',
          endDate: '2025-07-12',
          hipecTempC: 41.5,
          hipecDurationMin: 90,
          hipecDrugs: '顺铂 + 多柔比星',
          cycleNo: '根治性局部区域治疗',
          statusText: '已完成',
          org: '示例肿瘤医院腹膜肿瘤外科',
          note: '术后第 14 天出院'
        },
        {
          id: 'tr_b2',
          courseKind: 'systemic_chemo',
          title: '培美曲塞 + 卡铂（4 周期）',
          regimenText: '培美曲塞 500mg/m² + 卡铂 AUC 5 q21d × 4 周期（叶酸及维生素 B12 预处理）',
          startDate: '2026-03-10',
          endDate: '2026-05-26',
          hipecTempC: null,
          hipecDurationMin: null,
          hipecDrugs: null,
          cycleNo: '第 1-4 周期',
          statusText: '已完成',
          org: '示例肿瘤医院肿瘤内科',
          note: '因腹膜后小淋巴结轻度增大启动全身治疗，4 周期后影像稳定'
        }
      ],
      labs: [
        { id: 'lb1', metricKey: 'CA125', date: '2025-07-01', carePhase: '术前评估期', value: 245.0, unit: 'U/mL', refLow: 0, refHigh: 35, method: '化学发光法', org: '示例医院', private: false },
        { id: 'lb2', metricKey: 'CA125', date: '2025-10-15', carePhase: '术后随访期', value: 28.4, unit: 'U/mL', refLow: 0, refHigh: 35, method: '化学发光法', org: '示例医院', private: false },
        { id: 'lb3', metricKey: 'CA125', date: '2026-02-20', carePhase: '全身治疗前', value: 64.2, unit: 'U/mL', refLow: 0, refHigh: 35, method: '化学发光法', org: '示例医院', private: false },
        { id: 'lb4', metricKey: 'CA125', date: '2026-06-05', carePhase: '全身治疗后', value: 31.0, unit: 'U/mL', refLow: 0, refHigh: 35, method: '化学发光法', org: '示例医院', private: false },
        { id: 'lb5', metricKey: 'CA125', date: '2026-11-12', carePhase: '随访期', value: 26.8, unit: 'U/mL', refLow: 0, refHigh: 35, method: '化学发光法', org: '示例医院', private: false },

        { id: 'lb6', metricKey: 'SMRP', date: '2025-07-01', carePhase: '术前评估期', value: 4.10, unit: 'nmol/L', refLow: 0, refHigh: 1.5, method: 'ELISA 法', org: '示例医院', private: false },
        { id: 'lb7', metricKey: 'SMRP', date: '2025-10-15', carePhase: '术后随访期', value: 1.18, unit: 'nmol/L', refLow: 0, refHigh: 1.5, method: 'ELISA 法', org: '示例医院', private: false },
        { id: 'lb8', metricKey: 'SMRP', date: '2026-02-20', carePhase: '全身治疗前', value: 1.95, unit: 'nmol/L', refLow: 0, refHigh: 1.5, method: 'ELISA 法', org: '示例医院', private: false },
        { id: 'lb9', metricKey: 'SMRP', date: '2026-06-05', carePhase: '全身治疗后', value: 1.24, unit: 'nmol/L', refLow: 0, refHigh: 1.5, method: 'ELISA 法', org: '示例医院', private: false },
        { id: 'lb10', metricKey: 'SMRP', date: '2026-11-12', carePhase: '随访期', value: 1.12, unit: 'nmol/L', refLow: 0, refHigh: 1.5, method: 'ELISA 法', org: '示例医院', private: false },

        { id: 'lb11', metricKey: 'ABD_CIRC', date: '2025-07-01', carePhase: '术前评估期', value: 94.0, unit: 'cm', method: '卷尺脐周测量', org: '本人自录', private: false },
        { id: 'lb12', metricKey: 'ABD_CIRC', date: '2025-10-15', carePhase: '术后随访期', value: 82.5, unit: 'cm', method: '卷尺脐周测量', org: '本人自录', private: false },
        { id: 'lb13', metricKey: 'ABD_CIRC', date: '2026-06-05', carePhase: '全身治疗后', value: 83.0, unit: 'cm', method: '卷尺脐周测量', org: '本人自录', private: false },
        { id: 'lb14', metricKey: 'ABD_CIRC', date: '2026-11-12', carePhase: '随访期', value: 82.2, unit: 'cm', method: '卷尺脐周测量', org: '本人自录', private: false },

        { id: 'lb15', metricKey: 'WEIGHT', date: '2025-07-01', carePhase: '术前评估期', value: 59.5, unit: 'kg', method: '晨起空腹电子秤', org: '本人自录', private: false },
        { id: 'lb16', metricKey: 'WEIGHT', date: '2025-10-15', carePhase: '术后随访期', value: 54.0, unit: 'kg', method: '晨起空腹电子秤', org: '本人自录', private: false },
        { id: 'lb17', metricKey: 'WEIGHT', date: '2026-06-05', carePhase: '全身治疗后', value: 55.8, unit: 'kg', method: '晨起空腹电子秤', org: '本人自录', private: false },
        { id: 'lb18', metricKey: 'WEIGHT', date: '2026-11-12', carePhase: '随访期', value: 56.4, unit: 'kg', method: '晨起空腹电子秤', org: '本人自录', private: false },

        { id: 'lb19', metricKey: 'ALB', date: '2025-07-01', carePhase: '术前评估期', value: 32.0, unit: 'g/L', refLow: 40, refHigh: 55, method: '溴甲酚绿法', org: '示例医院', private: false },
        { id: 'lb20', metricKey: 'ALB', date: '2025-10-15', carePhase: '术后随访期', value: 39.2, unit: 'g/L', refLow: 40, refHigh: 55, method: '溴甲酚绿法', org: '示例医院', private: false },
        { id: 'lb21', metricKey: 'ALB', date: '2026-06-05', carePhase: '全身治疗后', value: 40.5, unit: 'g/L', refLow: 40, refHigh: 55, method: '溴甲酚绿法', org: '示例医院', private: false },
        { id: 'lb22', metricKey: 'ALB', date: '2026-11-12', carePhase: '随访期', value: 41.8, unit: 'g/L', refLow: 40, refHigh: 55, method: '溴甲酚绿法', org: '示例医院', private: false },

        { id: 'lb23', metricKey: 'HB', date: '2025-10-15', carePhase: '术后随访期', value: 108, unit: 'g/L', refLow: 115, refHigh: 150, method: '血常规', org: '示例医院', private: false },
        { id: 'lb24', metricKey: 'HB', date: '2026-04-15', carePhase: '全身治疗期', value: 98, unit: 'g/L', refLow: 115, refHigh: 150, method: '血常规', org: '示例医院', private: false },
        { id: 'lb25', metricKey: 'HB', date: '2026-11-12', carePhase: '随访期', value: 116, unit: 'g/L', refLow: 115, refHigh: 150, method: '血常规', org: '示例医院', private: false },

        { id: 'lb26', metricKey: 'EGFR', date: '2025-07-01', carePhase: '术前评估期', value: 82, unit: 'mL/min/1.73m²', refLow: 60, refHigh: 120, method: 'CKD-EPI 估算', org: '示例医院', private: false },
        { id: 'lb27', metricKey: 'EGFR', date: '2026-02-20', carePhase: '全身治疗前', value: 74, unit: 'mL/min/1.73m²', refLow: 60, refHigh: 120, method: 'CKD-EPI 估算', org: '示例医院', private: false },
        { id: 'lb28', metricKey: 'EGFR', date: '2026-11-12', carePhase: '随访期', value: 76, unit: 'mL/min/1.73m²', refLow: 60, refHigh: 120, method: 'CKD-EPI 估算', org: '示例医院', private: false },

        { id: 'lb29', metricKey: 'BLOATING_DISTRESS', date: '2025-07-01', carePhase: '术前评估期', value: 6, unit: '分', method: 'NRS 0-10 自评', org: '本人自录', private: false },
        { id: 'lb30', metricKey: 'BLOATING_DISTRESS', date: '2026-04-15', carePhase: '全身治疗期', value: 3, unit: '分', method: 'NRS 0-10 自评', org: '本人自录', private: false },
        { id: 'lb31', metricKey: 'BLOATING_DISTRESS', date: '2026-11-12', carePhase: '随访期', value: 1, unit: '分', method: 'NRS 0-10 自评', org: '本人自录', private: false }
      ],
      ascitesLogs: [
        {
          id: 'asc_b1',
          loggedOn: '2025-07-03',
          procedureKind: '术前腹腔穿刺放液',
          volumeMl: 1200,
          fluidAppearance: '淡黄色清亮',
          albuminSupplementText: '人血白蛋白 10g 静脉输注',
          symptomReliefText: '腹胀明显减轻',
          org: '示例肿瘤医院',
          note: '术后迄今未再出现需要穿刺的大量腹水',
          private: false
        }
      ],
      circumferenceLogs: [
        { id: 'cw_b1', measuredOn: '2026-06-05', postureProtocol: '晨起空腹平卧脐周卷尺测量', measurer: '本人自测', abdCircCm: 83.0, weightKg: 55.8, edemaNote: '无水肿', bloatingNrs: 2, note: '4周期化疗结束后', private: false },
        { id: 'cw_b2', measuredOn: '2026-11-12', postureProtocol: '晨起空腹平卧脐周卷尺测量', measurer: '本人自测', abdCircCm: 82.2, weightKg: 56.4, edemaNote: '无水肿', bloatingNrs: 1, note: '腹围稳定，体重回升', private: false }
      ],
      nutritionLogs: [
        { id: 'nut_b1', loggedOn: '2026-11-10', supportMode: '日常高蛋白均衡饮食', proteinIntakeText: '每日约 70g 蛋白', appetiteNrs: 8, giToleranceText: '食欲良好，排便每日 1 次成形', adherenceNote: '白蛋白维持 41.8 g/L', private: false }
      ],
      symptomLogs: [
        { id: 'sym_b1', loggedOn: '2026-11-12', bloatingNrs: 1, painNrs: 0, dyspneaNrs: 0, ecogText: '可独立买菜散步 40 分钟', careMeasure: '常规随访与适度步行', documentedBy: '本人记录', note: '', private: false }
      ],
      meds: [
        { id: 'med_b1', name: '复合维生素 B 族', schedule: '每日1片 随餐口服', since: '2026-06-01', note: '化疗后营养补充', private: false }
      ],
      visitPrep: [
        { id: 'vp_b1', itemKind: 'question', content: '目前 CA125 26.8、SMRP 1.12 均在常规范围，下次腹盆增强 CT 复查间隔可否仍保持 3 个月？', sourceRef: '随访期指标平稳', selectedForExport: true, addedOn: '2026-11-14', answered: false, private: false },
        { id: 'vp_b2', itemKind: 'question', content: '既往培美曲塞+卡铂后 eGFR 稳定在 76，若未来需二线治疗或双免方案，哪些临床试验值得提前了解？', sourceRef: '临床试验检索', selectedForExport: true, addedOn: '2026-11-15', answered: false, private: false }
      ],
      feelings: [
        { id: 'feel_b1', kind: 'feel', notedOn: '2026-11-08', topic: '复查前的失眠', body: '每次临近三个月一次的 CT 和抽血，前两天总是心慌睡不好，怕看到指标又往上涨。', author: '本人', private: true },
        { id: 'feel_b2', kind: 'family', notedOn: '2026-11-11', topic: '女儿请假陪诊的压力', body: '女儿每次专门从外地请假回来陪我复查，看她这么奔波心里很过意不去。', author: '本人', private: true }
      ],
      reports: [
        {
          id: 'rep_b1',
          title: 'CRS+HIPEC 手术记录与术后大病理',
          kind: 'CRS+HIPEC手术记录',
          reportedOn: '2025-07-18',
          sourceState: '原件已登记',
          keyFinding: '术中 PCI 14 分，完成全腹膜剥脱达到 CC-0；顺铂+多柔比星 41.5℃ 热灌注 90 分钟。',
          fullText: '2025-07-12 行 CRS+HIPEC，术中探查 PCI 14 分，行全大网膜切除、双侧壁层腹膜及盆腔腹膜剥脱，肉眼无残留（CC-0）。随后予顺铂 75mg/m² + 多柔比星 15mg/m² 于 41.5℃ 腹腔热灌注 90 分钟。',
          private: false
        },
        {
          id: 'rep_b2',
          title: '2026-11 定期随访生化与标志物检验单',
          kind: '肿瘤标志物生化',
          reportedOn: '2026-11-12',
          sourceState: '原件已登记',
          keyFinding: 'CA125 26.8 U/mL，SMRP 1.12 nmol/L，ALB 41.8 g/L，Hb 116 g/L，eGFR 76 mL/min/1.73m²。',
          fullText: 'CA125: 26.8 U/mL；SMRP: 1.12 nmol/L；ALB: 41.8 g/L；Hb: 116 g/L；eGFR: 76 mL/min/1.73m²。',
          private: false
        }
      ],
      docs: [
        { id: 'doc_b1', name: '2025-07-18_CRS_HIPEC手术与病理报告.pdf', docType: '手术与病理', docDate: '2025-07-18', state: '已核对', private: false },
        { id: 'doc_b2', name: '2026-11-12_随访CA125_SMRP_生化.pdf', docType: '检验报告', docDate: '2026-11-12', state: '已核对', private: false }
      ],
      hospitals: [
        { id: 'h_b1', name: '示例肿瘤医院', dept: '腹膜肿瘤外科 / 肿瘤内科', contact: '门诊 3 楼 MDT 诊区', ver: 1 }
      ],
      savedTrials: ['NCT04577326', 'NCT03890122']
    }
  ]

  global.DEMO_DATA = {
    TODAY: '2026-11-24',
    METRIC_GROUPS: METRIC_GROUPS,
    METRIC_DEFS: METRIC_DEFS,
    TRIAL_SNAPSHOT_META: TRIAL_SNAPSHOT_META,
    TRIAL_SAMPLES: TRIAL_SAMPLES,
    profiles: profiles
  }
})(typeof window !== 'undefined' ? window : globalThis)
