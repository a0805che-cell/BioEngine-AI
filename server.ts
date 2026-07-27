import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import {
  CURRICULUM_DOCS,
  PRESET_MISCONCEPTIONS,
  BLOOMS_TAXONOMY_MAP,
  REGIONAL_SUSTAINABILITY_TOPICS,
} from "./src/data/curriculumData";
import { getPythonCodeTemplate } from "./src/data/pythonScriptGenerator";
import { generateDynamicUniqueQuestion } from "./src/data/fallbackQuestions";

// Initialize Express App with Dynamic Cloud PORT
const app = express();
const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;
const FASTAPI_URL = process.env.FASTAPI_URL || "http://127.0.0.1:8000";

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

// Helper for RAG retrieval over in-memory knowledge base with Regional Sustainability context
function retrieveRelevantDocs(queryUnit: string, sustainabilityTopic: string = ""): string {
  const matched = CURRICULUM_DOCS.filter(
    (doc) =>
      doc.unit.includes(queryUnit) ||
      queryUnit.includes(doc.unit) ||
      doc.content.includes(queryUnit)
  );

  const docsToUse = matched.length > 0 ? matched : CURRICULUM_DOCS;
  let context = docsToUse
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

  if (sustainabilityTopic) {
    const matchedSust = REGIONAL_SUSTAINABILITY_TOPICS.find(
      (st) => st.topic === sustainabilityTopic || st.unit === queryUnit
    );
    if (matchedSust) {
      context += `\n=====================\n【地方永續生態特別情境案例】:\n- 主題: ${matchedSust.topic}\n- 情境背景: ${matchedSust.context}\n`;
    }
  }

  return context;
}

// Helper to check if FastAPI server is responding
async function tryProxyToFastAPI(endpoint: string, body: any): Promise<{ success: boolean; data?: any }> {
  try {
    const response = await fetch(`${FASTAPI_URL}${endpoint}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (response.ok) {
      const data = await response.json();
      return { success: true, data };
    }
  } catch (e) {
    // FastAPI is not running on 8000, fallback to Node Express handling
  }
  return { success: false };
}

// API Route: Generate Diagnostic Question
app.post("/api/generate-question", async (req, res) => {
  const {
    unit = "光合作用與養分合成",
    misconceptions = [],
    context_style = "地方永續生態情境",
    difficulty = "medium",
    blooms_level = "分析",
    sustainability_topic = "日月潭外來種生態平衡",
    custom_prompt = "",
  } = req.body;

  // Try proxying to Python FastAPI backend first
  const fastapiRes = await tryProxyToFastAPI("/api/v2/generate-question", {
    unit,
    misconceptions,
    context_style,
    difficulty,
    blooms_level,
    sustainability_topic,
    custom_prompt,
  });

  if (fastapiRes.success && fastapiRes.data) {
    return res.json(fastapiRes.data);
  }

  // Node Express Native Gemini RAG / Procedural Dynamic Generation
  const ragContext = retrieveRelevantDocs(unit, sustainability_topic);
  const uniqueSeed = Date.now().toString(36) + "_" + Math.random().toString(36).substring(2, 7);

  if (process.env.GEMINI_API_KEY) {
    try {
      const misconceptionsText =
        misconceptions.length > 0
          ? misconceptions.map((m: string, idx: number) => `${idx + 1}. ${m}`).join("\n")
          : "1. 植物夜間只進行呼吸作用，白天只進行光合作用不進行呼吸作用\n2. 光合作用主要目的是幫助人類與動物製造氧氣\n3. 碳反應只在夜間發生";

      const systemInstruction = `你是一位台灣 108 課綱國中生物命題專家與診斷評量專家。
【極重要要求一：題目內容必須具備獨特性 (Unique Scenario Seed: ${uniqueSeed})】
每次生成題目時，情境設計、實驗參數、人物角色或生態背景「絕對禁止」重複！請隨機將正確答案分派給 A, B, C 或 D 中的任一選項！

【極重要要求二：難易度等級控制 (${difficulty.toUpperCase()})】
- 若難易度為【簡單 (easy)】：著重於 108 課綱基本概念記憶與辨析。
- 若難易度為【中等 (medium)】：著重於對照實驗探究與生活應用。
- 若難易度為【困難 (hard)】：著重於多變因綜合分析與地方永續生態衝擊評鑑。

【極重要要求三：內容兼具「基礎概念」與「迷思概念」】
- 選項 A, B, C, D 中：1 個正確選項精準呈現 108 課綱【基礎概念】，其餘 3 個選項精準誘陷【迷思概念】。
- 解析 (explanation) 必須包含【基礎概念導正】與【迷思概念拆解】。

【極重要要求四：嚴格領域邊界控制 (Guardrails)】
- 絕對嚴禁出現高中生物名詞（RuBP, 3-PGA, G3P, 卡爾文循環, PSI/PSII, 電子傳遞鏈, ATP 莫耳數, 糖解作用, 檸檬酸循環, 促胃液素, CCK, 卡氏帶）。

請以繁體中文輸出符合 Schema 的 JSON 數據。`;

      const userPrompt = `
【檢索到的 108 國中生物課綱與地方永續知識庫資料】:
${ragContext}

【指定單元/主題】: ${unit}
【指定難易度】: ${difficulty}
【布魯姆認知階層】: ${blooms_level} (${BLOOMS_TAXONOMY_MAP[blooms_level as keyof typeof BLOOMS_TAXONOMY_MAP] || ''})
【地方永續生態主題】: ${sustainability_topic || '臺灣在地生態保護'}
【情境風格】: ${context_style}
【目標常見迷思概念清單】:
${misconceptionsText}

${custom_prompt ? `【額外指示】: ${custom_prompt}` : ""}

請產出一道全新的國中生物診斷試題，確保題幹兼具「基礎概念」與「迷思概念誘答」，解析需說明觀念導正與迷思拆解。
`;

      const response = await ai.models.generateContent({
        model: "gemini-3.6-flash",
        contents: userPrompt,
        config: {
          systemInstruction,
          temperature: 0.8,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              question: {
                type: Type.STRING,
                description: "題目內文，需包含國中生實驗探究或地方永續發展生態情境（必須獨一無二）",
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
                description: "包含【基礎概念導正】與【迷思概念拆解】的完整解析（嚴禁寫出選項字母代號）",
              },
              scope_check: {
                type: Type.STRING,
                description: "說明此題為何完全符合國中課綱而非高中範疇",
              },
              misconception_distractor_mapping: {
                type: Type.OBJECT,
                description: "各選項所對應的迷思概念或基礎正確觀念",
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
      resultData.blooms_level = blooms_level;
      resultData.sustainability_topic = sustainability_topic;

      return res.json({ success: true, data: resultData });
    } catch (error: any) {
      console.warn("Gemini API 呼叫異常，啟動動態程序化出題引擎生成獨特試題:", error?.message || error);
    }
  }

  // 使用動態程序化出題引擎（確保即使無 API Key 亦能生成 100% 獨一無二試題，正解 A/B/C/D 隨機洗牌！）
  const dynamicQuestion = generateDynamicUniqueQuestion(unit, difficulty, blooms_level, sustainability_topic);
  dynamicQuestion.retrieved_context = [ragContext];

  return res.json({
    success: true,
    data: dynamicQuestion,
    isFallback: false,
    notice: "使用動態程序化出題引擎即時產出獨特診斷試題",
  });
});

// API Route: Diagnose Student Answer
app.post("/api/diagnose-answer", async (req, res) => {
  const { question, selectedOption } = req.body;
  if (!question || !selectedOption) {
    return res.status(400).json({ error: "Missing parameters" });
  }

  // Try proxying to Python FastAPI backend first
  const fastapiRes = await tryProxyToFastAPI("/api/v2/diagnose-answer", {
    question,
    selectedOption,
  });

  if (fastapiRes.success && fastapiRes.data) {
    return res.json(fastapiRes.data);
  }

  const isCorrect = selectedOption === question.correct_answer;
  const mappedMisconception =
    question.misconception_distractor_mapping?.[selectedOption] ||
    (isCorrect ? "無迷思，觀念正確" : question.targeted_misconception);

  try {
    if (process.env.GEMINI_API_KEY) {
      const prompt = isCorrect
        ? `
題目：${question.question}
學生選擇了正確答案，解析: ${question.explanation}
請以國中生物教師口吻，簡短肯定學生（50字內），並針對布魯姆認知階層【${question.blooms_level || '理解'}】總結核心概念。
`
        : `
題目：${question.question}
學生選擇的選項內容：${question.options[selectedOption]}
診斷出的學生迷思概念: ${mappedMisconception}
概念解析參考: ${question.explanation}
布魯姆認知階層: ${question.blooms_level || '分析'}

請身為資深國中生物教師，針對學生陷入的迷思概念（${mappedMisconception}），提供一段「蘇格拉底式 (Socratic Inquiry)」的引導與提問（約 120~180 字）：

【重要極嚴格禁令】：
1. 絕對禁止出現任何選項字母或代號（例如：嚴禁寫出「選項 A」、「選項 B」、「選 (A)」）！
2. 絕對禁止直接告訴學生哪一個選項對或哪一個選項錯。
3. 請運用蘇格拉底式提問引導，啟發學生進行邏輯思考與觀念自我修正。
4. 結尾鼓勵學生仔細閱讀引導後，再次回到上方題目重新選擇選項！
`;

      const response = await ai.models.generateContent({
        model: "gemini-3.6-flash",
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
        blooms_level: question.blooms_level,
      });
    }
  } catch (error: any) {
    console.warn("Gemini API diagnose failed, using offline fallback feedback:", error?.message || error);
  }

  const cleanExplanation = (question.explanation || "")
    .replace(/正確答案為\s*[A-D][。,\s]*/g, "")
    .replace(/選項\s*[A-D][：:\s\w\u4e00-\u9fa5]*[；;。]?/g, "")
    .trim();

  const fallbackFeedback = isCorrect
    ? `太棒了！觀念非常清晰！\n觀念解析：${cleanExplanation}`
    : `思考引導：發現你目前思考時可能陷入了迷思『${mappedMisconception}』。\n\n🤔 【蘇格拉底式思考引導 - 布魯姆認知層級 ${question.blooms_level || '分析'}】\n請仔細想想：生物進行此生理作用的核心目的為何？在不同環境條件下，細胞的基礎代謝會停止嗎？\n\n💡 【關鍵觀念導正】\n${cleanExplanation}\n\n👉 請仔細閱讀上述觀念與引導後，重新選擇選項！`;

  return res.json({
    success: true,
    isCorrect,
    diagnosedMisconception: isCorrect ? null : mappedMisconception,
    feedback: fallbackFeedback,
    blooms_level: question.blooms_level,
  });
});

// API Route: Get Python Script Code
app.get("/api/python-script", (_req, res) => {
  const code = getPythonCodeTemplate();
  res.setHeader("Content-Type", "text/plain; charset=utf-8");
  res.send(code);
});

// API Route: Get Knowledge Base with Bloom's Taxonomy and Regional Sustainability
app.get("/api/curriculum-docs", (_req, res) => {
  res.json({
    curriculum: CURRICULUM_DOCS,
    misconceptions: PRESET_MISCONCEPTIONS,
    blooms_taxonomy: BLOOMS_TAXONOMY_MAP,
    sustainability_topics: REGIONAL_SUSTAINABILITY_TOPICS,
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
