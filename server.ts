import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import { CURRICULUM_DOCS, PRESET_MISCONCEPTIONS } from "./src/data/curriculumData";
import { getPythonCodeTemplate } from "./src/data/pythonScriptGenerator";
import { getRandomFallbackQuestion } from "./src/data/fallbackQuestions";

// Initialize Express App
const app = express();
const PORT = 3000;

app.use(express.json());

// Initialize Gemini Client
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

// Helper for simple RAG retrieval over in-memory knowledge base
function retrieveRelevantDocs(queryUnit: string): string {
  const matched = CURRICULUM_DOCS.filter(
    (doc) =>
      doc.unit.includes(queryUnit) ||
      queryUnit.includes(doc.unit) ||
      doc.content.includes(queryUnit)
  );

  const docsToUse = matched.length > 0 ? matched : CURRICULUM_DOCS;
  return docsToUse
    .map(
      (d) => `【單元: ${d.unit} | 標題: ${d.title}】
${d.content}

[108 國中生物範疇重點]:
${d.junior_high_boundaries.map((b) => `- ${b}`).join("\n")}

[高中生物禁止過載範疇 (Negative Constraints)]:
${d.senior_high_prohibited_topics.map((p) => `- ${p}`).join("\n")}
`
    )
    .join("\n=====================\n");
}

// API Route: Generate Diagnostic Question
app.post("/api/generate-question", async (req, res) => {
  const {
    unit = "光合作用與養分合成",
    misconceptions = [],
    context_style = "實驗探究情境",
    difficulty = "medium",
    custom_prompt = "",
    previous_questions = [],
    scenario_seed = `SEED-${Math.floor(100000 + Math.random() * 900000)}`,
    question_index = 1,
  } = req.body;

  const ragContext = retrieveRelevantDocs(unit);
  const qIndexNum = Number(question_index) || 1;

  try {
    const misconceptionsText =
      misconceptions.length > 0
        ? misconceptions.map((m: string, idx: number) => `${idx + 1}. ${m}`).join("\n")
        : "1. 植物夜間只進行呼吸作用，白天只進行光合作用不進行呼吸作用\n2. 光合作用主要目的是幫助人類與動物製造氧氣\n3. 碳反應只在夜間發生";

    // Progressive focus rules to guarantee 5 completely distinct questions in a test set
    const progressiveFocuses: Record<number, string> = {
      1: "【第 1 題專屬主題 (🟢 簡單 - 核心概念記憶與辨析)】重點：108 課綱基礎定義、器官/細胞構造與原料產物對應。題幹簡潔直觀。絕對禁止設計任何實驗步驟、黑布遮光、酒精加熱或數據圖表！",
      2: "【第 2 題專屬主題 (🟢 簡單 - 觀念延伸與養分轉化/器官機制)】重點：養分轉化（如葡萄糖變澱粉）、器官生理機制或日常生活現象觀察。主角與題目故事絕對不可以與第1題重複！",
      3: "【第 3 題專屬主題 (🟡 中等 - 經典對照實驗與步驟/藥劑除錯)】重點：對照組與實驗組變因控制、檢驗試劑（如酒精水浴隔水加熱去色、碘液、澄清石灰水）與步驟目的分析。",
      4: "【第 4 題專屬主題 (🟡 中等 - 24小時動態數據與圖表曲線解析)】重點：24 小時氣體感測器（CO2/O2）、生理變化曲線圖表或數據統計對照推論，重點放在連續數據呈現下的迷思除錯。",
      5: "【第 5 題專屬主題 (🔴 困難 - 綜合多變因深度分析與農藝/生態/疾病實務)】重點：農藝溫室極限光照/CO2 補充、生態系多變因相互作用、生理失調疾病或同儕對話多重迷思誘答陷阱。",
    };

    const currentFocusDirective = progressiveFocuses[qIndexNum] || progressiveFocuses[1];

    // Personas and angles varied systematically by (seed + qIndex)
    const personas = [
      "生物探究社團的阿傑與莉莉",
      "國一科學展覽小組的小華與小美",
      "校園溫室實驗組的陳老師與學生",
      "農業試驗所實習生老張與研究員",
      "國中生物課組別小明與同組同學",
      "校園生態池觀察隊的林同學",
      "自然科探究手冊中的實驗小組",
      "國一生物科實驗對比小組",
    ];
    const experimentAngles = [
      "觀念定義與對錯辨析",
      "器官功能與物質轉化現象",
      "對照組與實驗組變因控制及試劑步驟",
      "氣體濃度感測器 24 小時動態變化曲線分析",
      "生活農藝實務與農作物栽培極限探究",
      "學生同儕討論對話中的觀念迷思除錯",
    ];

    const seedNum = Array.from(String(scenario_seed)).reduce((acc, char) => acc + char.charCodeAt(0), 0) + Date.now() + qIndexNum * 13;
    const personaIndex = (seedNum + qIndexNum) % personas.length;
    const angleIndex = (seedNum + qIndexNum * 2) % experimentAngles.length;

    const randomPersona = personas[personaIndex];
    const randomAngle = experimentAngles[angleIndex];
    const uniqueNonce = `${scenario_seed}_Q${qIndexNum}_${Date.now()}_${Math.floor(Math.random() * 100000)}`;

    const systemInstruction = `你是一位台灣 108 課綱國中生物命題專家與診斷評量專家。
你必須嚴格根據檢索到的「國中生物課綱內容」與「常見迷思概念清單」，設計一道具備「素養探究情境」的診斷單選題。

【核心原則一：每題內容完全獨一無二 (Absolute Zero-Duplicate Enforcement)】
- 當前題號：測驗中的 【第 ${qIndexNum} 題 / 共 5 題】
- 本題指定極限任務：${currentFocusDirective}
- 本次指定情境主角：【${randomPersona}】
- 本次指定探究切入點：【${randomAngle}】
- 每次產出試題時，題目情境、故事主角、實驗裝置、題目問題與選項「絕對禁止與過去產出的題目重複或相似」！

【核心原則二：試題內容結合基礎概念與迷思概念 (Integration of Core Concepts & Misconceptions)】
- 題目與解析必須同時揉合國中生物『基礎核心觀念』與『學生常見迷思概念』：
  1. 正確選項（Correct Option）：1 個正確選項精準呈現 108 課綱基礎概念（如：呼吸作用無時無刻進行、膽汁僅具乳化作用非化學分解等）。
  2. 誘答選項（Distractors）：2~3 個錯誤選項精準對應學生常見迷思（如：以為白天不進行呼吸作用、以為光合作用主要目的是幫動物造氧）。
  3. 雙重診斷解析（Explanation）：解析欄位 (explanation) 必須嚴格結構化寫出以下兩大部分：
     【基礎概念導正】
     （精準闡述 108 課綱基礎正確觀念）
     【迷思概念拆解】
     （分別解析錯誤選項如何對應學生常見迷思概念並予以拆解說明）
     注意：解析中絕對嚴禁寫出『正確答案為 A/B/C/D』或『選項 A/B/C/D』等字眼！

【核心原則三：難易度分級標準 (Difficulty Level Guidelines)】
- 🟢 簡單 (Easy)：著重於 108 課綱基本概念記憶與辨析，題幹直接明確。
- 🟡 中等 (Medium)：著重於對照實驗探究、圖表數據分析與日常生活情境應用。
- 🔴 困難 (Hard)：著重於多變因綜合分析、地方永續生態衝擊評鑑或深度誘導性迷思概念。

【核心原則四：嚴格領域邊界控制 (Strict Scope Guardrails - 負向約束)】
- 題目與選項「絕對禁止」出現任何高中生物範疇！
- 負向約束禁區（絕對嚴禁出現以下高中生物名詞或機制）：
  1. 絕對禁止出現卡爾文循環 (Calvin cycle) 細節、RuBP、3-PGA、G3P 化合物。
  2. 絕對禁止出現 C3、C4、CAM 植物路徑分析與構造差異。
  3. 絕對禁止出現光系統 I (PSI)、光系統 II (PSII) 或電子傳遞鏈 (ETC) 複合體。
  4. 絕對禁止出現 ATP 具體莫耳生成數計算（如 30/32 ATP 生成算式）。
  5. 絕對禁止出現糖解作用 (Glycolysis)、檸檬酸循環 (TCA cycle) 生化步驟。
  6. 絕對禁止出現消化器官消化激素（Gastrin、Secretin、CCK）或壓力流假說、卡氏帶等專有名詞。
- 光合作用僅能涵蓋：「光反應與碳反應（暗反應）之原料（水、CO2）、產物（氧氣、葡萄糖、水）、發生場所（葉綠體）與能量轉變概要」。

請以繁體中文輸出符合 Schema 的 JSON 數據。`;

    const difficultyText =
      difficulty === "easy"
        ? "簡單 (Easy: 直觀簡潔，檢測單一基礎觀念)"
        : difficulty === "hard"
        ? "困難 (Hard: 跨觀念整合、多重變因或圖表數據分析)"
        : "中等 (Medium: 標準素養實驗探究或生活情境)";

    const previousQuestionsPrompt =
      Array.isArray(previous_questions) && previous_questions.length > 0
        ? `【嚴禁重複極限條款】:\n此測驗前面幾題已出現過的題目題幹如下，本次第 ${qIndexNum} 題的【題目情境】、【主角名稱】、【實驗主題】與【問題與選項】**絕對禁止**與下列任何一題重複或相似：\n${previous_questions
            .map((q: string, i: number) => `=== 已用過第 ${i + 1} 題 ===\n${q.slice(0, 180)}`)
            .join("\n\n")}\n\n請務必根據【第 ${qIndexNum} 題專屬主題指令：${currentFocusDirective}】創造完全全新且不重覆的題目！`
        : "";

    const userPrompt = `
【檢索到的 108 國中生物課綱與知識庫資料】:
${ragContext}

【指定單元/主題】: ${unit}
【當前測驗題號】: 第 ${qIndexNum} 題 (共 5 題)
【第 ${qIndexNum} 題強制專屬主題規範】:
${currentFocusDirective}

【指定難易度設定】: ${difficultyText}
【指定情境風格】: ${context_style}
【目標常見迷思概念清單】:
${misconceptionsText}

${previousQuestionsPrompt}

【動態獨一無二生成識別碼 (Nonce)】: ${uniqueNonce}

${custom_prompt ? `【教師額外指示】: ${custom_prompt}` : ""}

請產出一道符合【第 ${qIndexNum} 題專屬主題規範】且內容完全全新、絕不重複的國中生物診斷試題（題幹必須同時包含基礎觀念情境與迷思概念誘答），並說明各選項對應的迷思診斷與國中課綱邊界檢核。
`;

    const response = await ai.models.generateContent({
      model: "gemini-2.0-flash",
      contents: userPrompt,
      config: {
        systemInstruction,
        temperature: 0.95,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            question: {
              type: Type.STRING,
              description: "題目內文，需包含國中生實驗探究或生活素養情境",
            },
            options: {
              type: Type.OBJECT,
              properties: {
                A: { type: Type.STRING, description: "選項 A" },
                B: { type: Type.STRING, description: "選項 B" },
                C: { type: Type.STRING, description: "選項 C" },
                D: { type: Type.STRING, description: "選項 D" },
              },
              required: ["A", "B", "C", "D"],
            },
            correct_answer: {
              type: Type.STRING,
              description: "正確選項代號，必須為 A, B, C, 或 D",
            },
            targeted_misconception: {
              type: Type.STRING,
              description: "此題主要診斷的核心迷思概念名稱",
            },
            explanation: {
              type: Type.STRING,
              description: "針對題目的國中生物核心觀念進行完整解析（絕對嚴禁包含「正確答案為 A/B/C/D」或「選項 A/B/C/D」等選項代號，方便學生閱讀完觀念後自主重選）",
            },
            scope_check: {
              type: Type.STRING,
              description: "說明此題為何完全符合國中課綱而非高中範疇（確認無高中過載知識）",
            },
            misconception_distractor_mapping: {
              type: Type.OBJECT,
              description: "各選項所對應的迷思概念（若為正確答案則填寫『正確觀念』）",
              properties: {
                A: { type: Type.STRING },
                B: { type: Type.STRING },
                C: { type: Type.STRING },
                D: { type: Type.STRING },
              },
            },
          },
          required: [
            "question",
            "options",
            "correct_answer",
            "targeted_misconception",
            "explanation",
            "scope_check",
          ],
        },
      },
    });

    const jsonText = response.text || "{}";
    const resultData = JSON.parse(jsonText);
    resultData.retrieved_context = [ragContext];
    resultData.unit = unit;
    resultData.difficulty = difficulty;

    return res.json({ success: true, data: resultData });
  } catch (error: any) {
    console.warn("Gemini API call failed, switching to local RAG fallback question bank:", error?.message || error);
    // Graceful fallback to pre-built high quality curriculum diagnostic question
    const fallbackQuestion = getRandomFallbackQuestion(unit, difficulty, previous_questions, scenario_seed, qIndexNum);
    fallbackQuestion.retrieved_context = [ragContext];

    return res.json({
      success: true,
      data: fallbackQuestion,
      isFallback: true,
      notice: "目前使用系統備用題庫載入標準診斷試題",
    });
  }
});

// API Route: Diagnose Student Answer
app.post("/api/diagnose-answer", async (req, res) => {
  const { question, selectedOption } = req.body;
  if (!question || !selectedOption) {
    return res.status(400).json({ error: "Missing parameters" });
  }

  const isCorrect = selectedOption === question.correct_answer;
  const mappedMisconception =
    question.misconception_distractor_mapping?.[selectedOption] ||
    (isCorrect ? "無迷思，觀念正確" : question.targeted_misconception);

  try {
    const prompt = isCorrect
      ? `
題目：${question.question}
學生選擇了正確答案，解析: ${question.explanation}
請以國中生物教師口吻，簡短肯定學生（50字內），並總結核心概念。
`
      : `
題目：${question.question}
學生選擇的選項內容：${question.options[selectedOption]}
診斷出的學生迷思概念: ${mappedMisconception}
概念解析參考: ${question.explanation}

請身為資深國中生物教師，針對學生陷入的迷思概念（${mappedMisconception}），提供一段「蘇格拉底式 (Socratic Inquiry)」的引導與提問（約 120~180 字）：

【重要極嚴格禁令】：
1. 絕對禁止出現任何選項字母或代號（例如：嚴禁寫出「選項 A」、「選項 B」、「選 (A)」、「正確答案為 B」等字母與直接答案）！
2. 絕對禁止直接告訴學生哪一個選項對或哪一個選項錯。
3. 請運用蘇格拉底式提問引導（例如：「請你試著想一想：細胞進行呼吸作用的核心目的為何？植物在白天有光照射時，細胞還需要維持生命能量嗎？」），啟發學生進行邏輯思考與觀念自我修正。
4. 結尾鼓勵學生仔細閱讀引導後，再次回到上方題目重新選擇選項！
`;

    const response = await ai.models.generateContent({
      model: "gemini-2.0-flash",
      contents: prompt,
      config: {
        temperature: 0.3,
      },
    });

    return res.json({
      success: true,
      isCorrect,
      diagnosedMisconception: isCorrect ? null : mappedMisconception,
      feedback: response.text,
    });
  } catch (error: any) {
    console.warn("Gemini API diagnose failed, using offline fallback feedback:", error?.message || error);
    
    const cleanExplanation = (question.explanation || "")
      .replace(/正確答案為\s*[A-D][。,\s]*/g, "")
      .replace(/選項\s*[A-D][：:\s\w\u4e00-\u9fa5]*[；;。]?/g, "")
      .trim();

    // Offline fallback feedback logic
    const fallbackFeedback = isCorrect
      ? `太棒了！觀念非常清晰！\n觀念解析：${cleanExplanation}`
      : `思考引導：發現你目前思考時可能陷入了迷思『${mappedMisconception}』。\n\n🤔 【蘇格拉底式思考引導】\n請仔細想想：生物進行此生理作用的核心目的為何？在不同環境條件下，細胞的基礎代謝會停止嗎？\n\n💡 【關鍵觀念導正】\n${cleanExplanation}\n\n👉 請仔細閱讀上述觀念與引導後，重新選擇選項！`;

    return res.json({
      success: true,
      isCorrect,
      diagnosedMisconception: isCorrect ? null : mappedMisconception,
      feedback: fallbackFeedback,
    });
  }
});

// API Route: Get Python Script Code
app.get("/api/python-script", (_req, res) => {
  const code = getPythonCodeTemplate();
  res.setHeader("Content-Type", "text/plain; charset=utf-8");
  res.send(code);
});

// API Route: Get Knowledge Base
app.get("/api/curriculum-docs", (_req, res) => {
  res.json({
    curriculum: CURRICULUM_DOCS,
    misconceptions: PRESET_MISCONCEPTIONS,
  });
});

// Setup Vite / Production Static Serving
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();

