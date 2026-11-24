/* 36 号 · 疾病概要（腹膜间皮瘤 Peritoneal Mesothelioma · 小腹宝 PeriPal · NCCN #41）
 * 四段固定顺序：definition → evidence → landscape → trend
 * 仅陈述公开指南与实采事实，不作诊断或个体推荐。 */
window.DISEASE_PRIMER = {
  disease: '腹膜间皮瘤（Peritoneal Mesothelioma · ICD-10: C45.1）',
  brand: '小腹宝 PeriPal',
  updated: '2026-11-24',
  disclaimer: '本概要基于公开医学指南与本地整理资料撰写（当前 0 患者访谈 · 0 临床审核），仅供背景认知与复诊沟通准备，不构成诊断或个体化治疗选择。',
  sections: [
    {
      id: 'definition',
      title: '1. 定义',
      intro: '腹膜间皮瘤是原发于腹膜壁层与脏层间皮细胞的罕见恶性肿瘤，约占全部间皮瘤的 10%～15%，临床常表现为腹胀、腹水、腹痛或腹部包块，部分患者存在既往石棉接触史，但也可无明确接触史（尤其 BAP1 胚系/体细胞缺失人群）。',
      points: [
        '组织学三大亚型（WHO 胸膜与心包肿瘤分类延伸适用）：① 上皮样型（Epithelioid，约占 75%～80%，常呈管状乳头状或实性排列）；② 双相型（Biphasic，同时含上皮样与肉瘤样成分，各占 ≥10%）；③ 肉瘤样型（Sarcomatoid，预后相对更具挑战）。',
        '关键免疫组化与分子标志物：经典间皮标志物 Calretinin、WT-1、D2-40（Podoplanin）、CK5/6 常呈阳性，需与胃肠道或妇科腺癌腹膜转移鉴别；BAP1 核表达缺失及 MTAP/CDKN2A 缺失有助于鉴别良性间皮增生与提示潜在遗传易感性。',
        '腹膜癌指数（PCI）与细胞减灭完整度（CC 评分）：临床常采用 Sugarbaker 13 分区法评估腹膜肿瘤负荷（PCI 0–39 分），并在肿瘤细胞减灭术（CRS）后客观记录残留病灶大小（CC-0 无肉眼残留 / CC-1 ≤2.5mm / CC-2 2.5mm–2.5cm / CC-3 >2.5cm）。'
      ],
      sources: [
        {
          org: 'NCCN',
          doc: 'NCCN Clinical Practice Guidelines in Oncology: Mesothelioma: Peritoneal（NCCN #41）',
          version: '2025–2026（官方入口）',
          original: false,
          entry: true,
          url: 'https://www.nccn.org/guidelines/guidelines-detail?category=1&id=1510',
          kind: 'hub',
          note: 'NCCN 指南需在官网注册登录后查看，本台未随包分发原件'
        },
        {
          org: 'PSOGI / EURACAN',
          doc: 'Peritoneal Surface Oncology Group International (PSOGI) & EURACAN 弥漫性恶性腹膜间皮瘤临床共识',
          version: '2021',
          original: true,
          url: 'https://pubmed.ncbi.nlm.nih.gov/33540328/',
          kind: 'fulltext',
          note: 'PubMed 官方文献摘要页，整理 CRS+HIPEC、PCI 与 CC 评分字段口径'
        }
      ]
    },
    {
      id: 'evidence',
      title: '2. 医学资料规范和指南情况',
      intro: '本工作台仅对照公开权威指南与客观评价标准整理字段结构，明确标注“已取得原件”“官方入口（需自行注册）”与“未取得原件（据二次来源）”三类来源状态。',
      table: {
        head: ['机构', '文件', '版本 / 年份', '原件状态', '本台的用途'],
        rows: [
          [
            'NCCN',
            'NCCN Guidelines: Mesothelioma: Peritoneal',
            'NCCN #41',
            { url: 'https://www.nccn.org/guidelines/guidelines-detail?category=1&id=1510', kind: 'hub', text: '官方入口（需自行注册）↗', note: 'NCCN 临床版需在官网注册登录后阅读，本台未随包分发原件' },
            '目录对标、CRS+HIPEC 与全身培美曲塞铂类/双免治疗边界参照'
          ],
          [
            'PSOGI / EURACAN',
            'Clinical practice guidelines for malignant peritoneal mesothelioma',
            '2021',
            { url: 'https://pubmed.ncbi.nlm.nih.gov/33540328/', kind: 'fulltext', text: '官方 PubMed 页面 ↗' },
            '上皮样/双相/肉瘤样病理、BAP1、PCI 13 分区与 CC-0/1/2/3 字段定义'
          ],
          [
            'NCI / CTEP',
            'CTCAE 常见不良事件评价标准 v5.0',
            'v5.0（2017-11-27）',
            { url: 'https://ctep.cancer.gov/protocoldevelopment/electronic_applications/docs/CTCAE_v5_Quick_Reference_5x7.pdf', kind: 'pdf', text: '官方 PDF 原件 ↗' },
            '贫血、低白蛋白血症、肾功能（eGFR）及腹胀疼痛客观阈值对照（对照不是诊断）'
          ],
          [
            'ClinicalTrials.gov',
            'API v2 腹膜间皮瘤临床研究公开登记快照',
            '2026-11-24 快照',
            { url: 'https://clinicaltrials.gov/api/v2/studies?query.cond=peritoneal+mesothelioma', kind: 'dataset', text: '官方 API v2 数据集 ↗' },
            '91 项腹膜间皮瘤临床试验三要素检索与粗筛对照（登记状态一律未核实）'
          ]
        ]
      },
      sources: [
        {
          org: 'NCI / CTEP',
          doc: 'Common Terminology Criteria for Adverse Events (CTCAE) v5.0',
          version: 'v5.0',
          original: true,
          url: 'https://ctep.cancer.gov/protocoldevelopment/electronic_applications/docs/CTCAE_v5_Quick_Reference_5x7.pdf',
          kind: 'pdf',
          note: '用于血红蛋白、白蛋白与肾功能客观参考区间对照'
        }
      ]
    },
    {
      id: 'landscape',
      title: '3. 目前治疗全景概要',
      intro: '腹膜间皮瘤的临床处置高度依赖病理亚型、全身一般状况（ECOG）、腹膜癌指数（PCI）及能否达到完整细胞减灭（CC-0/1），多学科团队（MDT）评估是核心起点。',
      points: [
        '可切除且一般状况良好的上皮样型（及部分精选双相型）：肿瘤细胞减灭术联合腹腔热灌注化疗（CRS+HIPEC）是核心局部区域治疗手段，术中常记录 PCI 评分、CC 完整度及灌注温度（常见 41–43℃）、时长（常见 60–90 分钟）与顺铂/多柔比星/丝裂霉素 C 等药物。',
        '不可切除或术后复发/非上皮样型：全身系统治疗常用培美曲塞联合顺铂或卡铂（可联合贝伐珠单抗），或纳武利尤单抗联合伊匹木单抗（双免疫治疗）；部分患者在评估后参与针对间皮素（Mesothelin）、BAP1 或细胞治疗的临床研究。',
        '症状与支持照护：针对大量腹水引起的腹胀与呼吸困难，临床常行腹腔穿刺放液或置管引流，并关注血清白蛋白水平、高蛋白营养支持与肾功能保护（eGFR）。',
        '以上是文献与指南里列出的手段，按病期与线序排列，不代表任何一项适合你。选哪一个，这一句需要问你的医生。'
      ],
      sources: [
        {
          org: 'PSOGI / EURACAN',
          doc: '弥漫性恶性腹膜间皮瘤多学科治疗路径共识',
          version: '2021',
          original: true,
          url: 'https://pubmed.ncbi.nlm.nih.gov/33540328/',
          kind: 'fulltext',
          note: '用于梳理 CRS+HIPEC、全身治疗与支持照护路径'
        }
      ]
    },
    {
      id: 'trend',
      title: '4. 发展趋势与临床研究',
      intro: '截至 2026-11-24 从 ClinicalTrials.gov API v2 实测检索并合并去重，共收录 91 项腹膜间皮瘤相关临床研究（其中题目/适应症直接包含腹膜间皮瘤关键词 67 项，干预性研究 74 项，登记状态为招募中 RECRUITING 18 项，含中国/港澳台中心 6 项）。',
      points: [
        '免疫联合与双免治疗：PD-1/PD-L1 联合 CTLA-4 或联合培美曲塞/铂类及抗血管生成药物，正探索在不可切除或围术期腹膜间皮瘤中的应用。',
        '间皮素（Mesothelin）靶向与细胞治疗：包括针对间皮素的 CAR-T 细胞疗法、抗体偶联药物（ADC）及腹腔局部免疫微环境调控研究。',
        'CRS+HIPEC 方案优化与腹腔加压气雾化疗（PIPAC）：探索新型灌注药物组合、维持治疗及无法行 CRS 患者的微创腹腔局部给药路径。',
        '登记状态提示：本工作台内临床试验快照仅为 2026-11-24 公开登记字段，实际招募开放情况与入排标准均标记为「未核实」，须在 ClinicalTrials.gov 官方页面与主诊医生核实。'
      ],
      sources: [
        {
          org: 'ClinicalTrials.gov',
          doc: '腹膜间皮瘤临床试验公开快照（91 项实采）',
          version: '2026-11-24',
          original: true,
          url: 'https://clinicaltrials.gov/api/v2/studies?query.cond=peritoneal+mesothelioma',
          kind: 'dataset',
          note: '快照日期 2026-11-24，登记状态一律未核实'
        }
      ]
    }
  ]
}
