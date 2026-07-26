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
  } = req.body;

  const ragContext = retrieveRelevantDocs(unit);

  try {
    const misconceptionsText =
      misconceptions.length > 0
        ? misconceptions.map((m: string, idx: number) => `${idx + 1}. ${m}`).join("\n")
        : "1. 植物夜間只進行呼吸作用，白天只進行光合作用不進行呼吸作用\n2. 光合作用主要目的是幫助人類與動物製造氧氣\n3. 碳反應只在夜間發生";

    const systemInstruction = `你是一位台灣 108 課綱國中生物命題專家與診斷評量專家。
你必須嚴格根據檢索到的「國中生物課綱內容」與「常見迷思概念清單」，設計一道具備「素養探究情境」的診斷單選題。

【核心原則一：嚴格領域邊界控制 (Strict Scope Guardrails - 負向約束)】
- 題目與選項「絕對禁止」出現任何高中生物範疇！
- 負向約束禁區（絕對嚴禁出現以下高中生物名詞或機制）：
  1. 絕對禁止出現卡爾文循環 (Calvin cycle) 細節、RuBP、3-PGA、G3P 化合物。
  2. 絕對禁止出現 C3、C4、CAM 植物路徑分析與構造差異。
  3. 絕對禁止出現光系統 I (PSI)、光系統 II (PSII) 或電子傳遞鏈 (ETC) 複合體。
  4. 絕對禁止出現 ATP 具體莫耳生成數計算（如 30/32 ATP 生成算式）。
  5. 絕對禁止出現糖解作用 (Glycolysis)、檸檬酸循環 (TCA cycle) 生化步驟。
  6. 絕對禁止出現消化激素（Gastrin、Secretin、CCK）或壓力流假說、卡氏帶等專有名詞。
- 光合作用僅能涵蓋：「光反應與碳反應（暗反應）之原料（水、CO2）、產物（氧氣、葡萄糖、水）、發生場所（葉綠體）與能量轉變概要」。

【核心原則二：迷思概念誘答設計 (Misconception-Driven Distractor Design)】
- 在傳入的 4 個單選選項（A, B, C, D）中：
  - 1 個為完全正確的選項。
  - 2 到 3 個錯誤選項必須精準對應傳入的迷思概念清單，作為高誘惑力的迷思誘答選項（Distractors）。
- 選項敘述必須看似合理且符合學生直覺，以精準測試學生是否存有該迷思概念。

請以繁體中文輸出符合 Schema 的 JSON 數據。`;

    const userPrompt = `
【檢索到的 108 國中生物課綱與知識庫資料】:
${ragContext}

【指定單元/主題】: ${unit}
【難易度】: ${difficulty}
【情境風格】: ${context_style}
【目標常見迷思概念清單】:
${misconceptionsText}

${custom_prompt ? `【額外指示】: ${custom_prompt}` : ""}

請產出一道具備國中生物探究情境的診斷試題，並說明各選項對應的迷思診斷與國中課綱邊界檢核。
`;

    const response = await ai.models.generateContent({
      model: "gemini-3.6-flash",
      contents: userPrompt,
      config: {
        systemInstruction,
        temperature: 0.3,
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
    const fallbackQuestion = getRandomFallbackQuestion(unit);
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

