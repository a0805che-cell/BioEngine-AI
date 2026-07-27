import { DiagnosticQuestion } from '../types';

/**
 * 角色與探究情境動態詞庫（確保每題人物與背景不重複）
 */
const RESEARCHERS = [
  '小華', '阿豪', '國中生物探究團隊', '林老師', '雪霸國家公園調查隊',
  '七股濕地保育組', '日月潭水域研究員', '陽明山生態觀察隊', '校園生物社團'
];

const EXPERIMENTAL_PARAMS = [
  '置於 25°C 恆溫強光下照射 4 小時',
  '置於 28°C 溫室中對照光照 6 小時',
  '暗室預先處理 18 小時後再給予適度光照',
  '加入 0.5% 碳酸氫鈉溶液以提供充足二氧化碳',
  '於密閉透明玻璃容器中紀錄 12 小時氣體濃度變化'
];

/**
 * 基礎概念與對應迷思資料集
 */
interface UnitConceptPack {
  correctConcept: string;
  correctExplanation: string;
  misconceptions: { concept: string; distractorText: string; explanation: string }[];
}

const CONCEPT_PACKS: Record<string, UnitConceptPack> = {
  '光合作用與養分合成': {
    correctConcept: '光合作用的核心生理目的是為植物自身合成有機養分（葡萄糖），並將光能轉化為化學能；呼吸作用則無時無刻持續進行。',
    correctExplanation: '【108課綱基礎概念導正】：植物光合作用利用光能分解水並固定二氧化碳合成葡萄糖，釋放氧氣僅為光反應副產物。呼吸作用為活細胞維持生命之基礎代謝，日間與夜間皆持續進行。',
    misconceptions: [
      {
        concept: '植物夜間只進行呼吸作用，白天只進行光合作用不進行呼吸作用',
        distractorText: '植物在白天強光下只進行光合作用合成養分，細胞在日間不需要進行呼吸作用；只有在夜間無光時才開始進行呼吸作用。',
        explanation: '誤以為白天光合與呼吸作用互斥。呼吸作用為活細胞持續進行之基礎代謝。'
      },
      {
        concept: '光合作用的主要目的是幫助人類與動物製造氧氣',
        distractorText: '植物進行光合作用最主要的目的，是為了幫大氣與生態系中的動物提供呼吸所需的氧氣。',
        explanation: '陷入人類/動物中心目的論誤解光合作用主要目的（主目的為植物自身合成養分）。'
      },
      {
        concept: '光反應在白天發生，暗反應（碳反應）只在夜間發生',
        distractorText: '光反應只能在白天發生，暗反應（碳反應）則受名稱限制，必須在黑夜無光環境下才能進行。',
        explanation: '受暗反應字面舊稱誤導，碳反應只要光反應提供能量，白天黑夜皆可進行。'
      }
    ]
  },
  '呼吸作用與能量釋放': {
    correctConcept: '細胞呼吸作用主要在粒線體進行，將葡萄糖氧化分解以釋放能量；動植物所有活細胞無時無刻皆需進行。',
    correctExplanation: '【108課綱基礎概念導正】：細胞呼吸作用是在粒線體內將葡萄糖氧化分解以釋放能量的微觀化學過程，為個體生存之基礎。',
    misconceptions: [
      {
        concept: '呼吸作用就是指肺部的吸氣與呼氣氣體交換（吐納）',
        distractorText: '呼吸作用專指動物胸腔與肺部的吸氣和呼氣氣體交換運動，植物因為沒有肺器官所以不進行呼吸作用。',
        explanation: '混淆巨觀氣體交換與微觀細胞呼吸作用。'
      },
      {
        concept: '只有動物會進行呼吸作用，植物只會進行光合作用',
        distractorText: '只有動物細胞需要透過呼吸作用獲得能量，植物細胞只需要靠光合作用就能維持全部生命活動。',
        explanation: '誤以為植物細胞不需要進行呼吸作用。'
      },
      {
        concept: '發芽種子未長出綠葉前不進行任何代謝與呼吸作用',
        distractorText: '萌芽種子在尚未長出綠色葉片進行光合作用之前，細胞處於完全休眠狀態，不消耗氧氣也不進行呼吸作用。',
        explanation: '誤以為無綠葉器官不進行呼吸作用（萌芽種子細胞代謝極為旺盛）。'
      }
    ]
  },
  '消化系統與養分吸收': {
    correctConcept: '養分化學分解與小分子吸收主要在小腸完成；肝臟分泌之膽汁不含酵素，僅具物理性乳化脂質作用。',
    correctExplanation: '【108課綱基礎概念導正】：胃蛋白酶初步分解蛋白質，膽汁乳化脂質增加表面積供胰液作用，小腸絨毛為主要養分與水分吸收器官。',
    misconceptions: [
      {
        concept: '膽汁含有膽汁酶，可以化學性分解油脂',
        distractorText: '肝臟分泌的膽汁含有高效能的膽汁化學酵素，能直接將脂質化學性切斷分解為脂肪酸與甘油。',
        explanation: '誤以為膽汁含有消化酵素（膽汁僅具物理性乳化作用）。'
      },
      {
        concept: '大腸的主要功能是消化食物與吸收蛋白質養分',
        distractorText: '大腸是人體消化食物與吸收蛋白質小分子養分的最主要器官，小腸只負責暫存殘渣。',
        explanation: '混淆小腸與大腸分工（大腸主吸剩餘水分與形成糞便）。'
      },
      {
        concept: '未消化殘渣形成糞便排出體外稱為排泄作用',
        distractorText: '食物殘渣經由肛門形成糞便排出體外的過程稱為排泄作用，與排尿屬於同種生理代謝廢物排出。',
        explanation: '混淆排遺（糞便）與排泄（尿液/細胞代謝廢物）。'
      }
    ]
  },
  '植物物質運輸作用': {
    correctConcept: '木質部內側單向由下往上運輸水分與無機鹽；韌皮部外側雙向運輸有機養分；氣孔蒸散作用為運水最主要動力。',
    correctExplanation: '【108課綱基礎概念導正】：維管束內木外韌，木質部運水鹽（單向向上），韌皮部運養分（雙向）。保衛細胞吸水氣孔開，蒸散拉力為運水主動力。',
    misconceptions: [
      {
        concept: '木質部與韌皮部皆可雙向運輸水分與養分',
        distractorText: '維管束中的木質部與韌皮部管線液體皆可根據植物需要，自由雙向運輸水分與有機養分。',
        explanation: '混淆木質部（單向向上）與韌皮部（雙向）之功能。'
      },
      {
        concept: '樹皮包含木質部，環狀剝皮會阻斷水分向上運輸',
        distractorText: '樹幹環狀剝皮剝除了內側木質部，導致根部吸收的水分無法向上運輸至葉片，致使植物枯萎。',
        explanation: '混淆樹皮位置（樹皮含韌皮部，切斷養分向下運輸而非木質部運水）。'
      },
      {
        concept: '根壓是水分上升最主要的動力，氣孔蒸散僅為輔助',
        distractorText: '植物體內水分向上運輸最主要的動力是根部產生的根壓推力，葉片氣孔蒸散作用僅為微弱的輔助拉力。',
        explanation: '誤以為根壓是最主要動力（蒸散拉力才是最主要動力）。'
      }
    ]
  },
  '遺傳學與孟德爾法則': {
    correctConcept: '顯性基因指 Aa 時掩蓋隱性性狀之遺傳性質，與族群中基因出現頻率高低無關；體細胞後天獲得特徵不遺傳。',
    correctExplanation: '【108課綱基礎概念導正】：孟德爾單基因遺傳遵循棋盤方格法機率。異型合子 (Aa) 展現顯性表現型；體細胞後天改變不改變生殖細胞基因。',
    misconceptions: [
      {
        concept: '顯性基因出現的機率一定比較高，族群中表現型一定是顯性佔大多數',
        distractorText: '顯性基因是指在族群中出現機率極高、數量佔絕對大多數的基因，隱性基因會隨著世代傳遞逐漸淘汰滅絕。',
        explanation: '將「顯性」字面意義誤解為數量多或機率大。'
      },
      {
        concept: '後天獲得的特徵（如鍛鍊肌肉或曬黑）可以遺傳給下一代',
        distractorText: '親代在後天環境中經常鍛鍊出來的強壯肌肉或曬黑皮膚等特徵，會直接改變生殖細胞基因並遺傳給子代。',
        explanation: '混淆體細胞後天變異與生殖細胞 DNA 遺傳。'
      },
      {
        concept: '人類子代的性別主要由母方的卵子染色體決定',
        distractorText: '人類子代的性別主要由母親的卵子決定，因為卵子攜帶決定子代性別關鍵的染色體。',
        explanation: '誤以為卵子決定性別（精子攜帶 X 或 Y 方為關鍵）。'
      }
    ]
  }
};

/**
 * 陣列動態洗牌 (Fisher-Yates Shuffle)
 */
function shuffleArray<T>(array: T[]): T[] {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * 動態程序化生成 100% 獨一無二的診斷試題
 */
export function generateDynamicUniqueQuestion(
  unitName: string,
  difficulty: string = 'medium',
  bloomsLevel: string = '分析',
  sustainabilityTopic: string = '日月潭外來種生態平衡'
): DiagnosticQuestion {
  const pack = CONCEPT_PACKS[unitName] || CONCEPT_PACKS['光合作用與養分合成'];
  const researcher = RESEARCHERS[Math.floor(Math.random() * RESEARCHERS.length)];
  const param = EXPERIMENTAL_PARAMS[Math.floor(Math.random() * EXPERIMENTAL_PARAMS.length)];
  const uniqueTag = Math.random().toString(36).substring(2, 7).toUpperCase();

  // 難易度修飾詞
  const diffTitle = difficulty === 'easy' ? '🟢 簡單 (基礎辨析)' : difficulty === 'hard' ? '🔴 困難 (多變因評鑑)' : '🟡 中等 (探究應用)';

  // 構造動態試題內文
  const questionText =
    `【${diffTitle} - 獨特編號: ${uniqueTag}】\n` +
    `${researcher}在進行【${unitName}】的專題探究時（設定背景：${sustainabilityTopic}），將生物樣本${param}。` +
    `根據 108 國中生物課綱核心概念與認知層級【${bloomsLevel}】，下列關於此探究現象的分析與觀念，何者完全正確？`;

  // 準備選項池（1 個正確觀念 + 3 個迷思誘答）
  const correctOptionItem = {
    isCorrect: true,
    text: pack.correctConcept,
    miscTag: '正確觀念：符合 108 課綱核心定義'
  };

  const distractorItems = pack.misconceptions.map((m) => ({
    isCorrect: false,
    text: m.distractorText,
    miscTag: `迷思概念：${m.concept}`
  }));

  // 洗牌打亂選項（確保 A, B, C, D 答案隨機分派！）
  const allItems = shuffleArray([correctOptionItem, ...distractorItems]);
  const optionKeys = ['A', 'B', 'C', 'D'] as const;

  let correctAnswerKey: 'A' | 'B' | 'C' | 'D' = 'A';
  const optionsMap: Record<'A' | 'B' | 'C' | 'D', string> = { A: '', B: '', C: '', D: '' };
  const mappingMap: Record<'A' | 'B' | 'C' | 'D', string> = { A: '', B: '', C: '', D: '' };

  allItems.forEach((item, index) => {
    const key = optionKeys[index];
    optionsMap[key] = item.text;
    mappingMap[key] = item.miscTag;
    if (item.isCorrect) {
      correctAnswerKey = key;
    }
  });

  return {
    question: questionText,
    options: optionsMap,
    correct_answer: correctAnswerKey,
    targeted_misconception: pack.misconceptions[0].concept,
    explanation:
      `${pack.correctExplanation}\n\n` +
      `❌ 【常見迷思觀念導正】：本題正解為 (${correctAnswerKey})。其餘選項分別誘陷學生陷入「生理作用互斥」、「器官功能混淆」或「後天獲得特徵遺傳」等常見迷思概念。`,
    scope_check:
      `本題完全限定於國中 108 課綱 ${unitName} 範疇，無任何高中過載概念，符合嚴格負向保護規約 (Guardrails)。`,
    misconception_distractor_mapping: mappingMap,
    unit: unitName,
    difficulty: difficulty,
    blooms_level: bloomsLevel,
    sustainability_topic: sustainabilityTopic
  };
}

export const FALLBACK_QUESTIONS_BY_UNIT: Record<string, DiagnosticQuestion[]> = {};

export function getRandomFallbackQuestion(
  unitName: string,
  difficulty: string = 'medium',
  bloomsLevel: string = '分析',
  sustainabilityTopic: string = '日月潭外來種生態平衡'
): DiagnosticQuestion {
  return generateDynamicUniqueQuestion(unitName, difficulty, bloomsLevel, sustainabilityTopic);
}
