export function getPythonCodeTemplate(): string {
  return `"""
================================================================================
台灣國中生物課綱診斷出題引擎 (108 課綱 RAG Diagnostic Question Engine)
================================================================================
語言/套件版本需求:
- Python 3.10+
- langchain-google-genai >= 1.0.0
- chromadb >= 0.4.0
- pydantic >= 2.0.0
- langchain >= 0.2.0

安裝依賴指令:
pip install langchain langchain-google-genai chromadb pydantic

環境變數設定:
export GEMINI_API_KEY="YOUR_GEMINI_API_KEY"
================================================================================
"""

import os
import json
from typing import Dict, List, Optional
from pydantic import BaseModel, Field

from langchain_google_genai import ChatGoogleGenerativeAI, GoogleGenerativeAIEmbeddings
from langchain_community.vectorstores import Chroma
from langchain_core.documents import Document
from langchain_core.prompts import ChatPromptTemplate
from langchain_core.output_parsers import PydanticOutputParser


# ==============================================================================
# 1. Pydantic 數據模型定義 (Data Schema Definition)
# ==============================================================================

class DiagnosticQuestionSchema(BaseModel):
    """國中生物診斷試題 JSON 結構化輸出模型"""
    question: str = Field(
        description="題目內文（必須包含國中生物素養導向或實驗探究情境）"
    )
    options: Dict[str, str] = Field(
        description="選項字典，鍵必須為 'A', 'B', 'C', 'D'，值為各選項內文"
    )
    correct_answer: str = Field(
        description="正確選項代號，必須為 'A', 'B', 'C' 或 'D'"
    )
    targeted_misconception: str = Field(
        description="此題主要診斷的學生迷思概念名稱"
    )
    explanation: str = Field(
        description="針對各選項 (A, B, C, D) 的觀點與誘答解析，特別說明錯誤選項誘陷了哪個迷思概念"
    )
    scope_check: str = Field(
        description="邊界管控檢核說明：詳細說明此題為何完全符合 108 國中生物課綱，且嚴格未出現任何高中生物範疇"
    )


# ==============================================================================
# 2. 108 國中生物知識庫預設資料 (Curriculum Vector DB Seed)
# ==============================================================================

CURRICULUM_KNOWLEDGE_BASE = [
    Document(
        page_content="""
【108課綱國中生物 - 光合作用重點】
1. 發生場所：植物細胞內的葉綠體（含有葉綠素）。
2. 光反應：需要光照。葉綠素吸收太陽光能，將水（H2O）分解產生氧氣（O2），並將光能轉化為化學能。氧氣釋放到大氣中或供植物自身呼吸作用。
3. 碳反應（暗反應）：不需要光照直接參與。利用光反應產生的能量與二氧化碳（CO2），經由酵素催化合成葡萄糖（C6H12O6）與水。
4. 能量轉換：將「光能」轉變為儲存在葡萄糖中的「化學能」。
5. 國中界限：僅限原料（水、CO2）、產物（O2、葡萄糖、水）、場所（葉綠體）與能量轉變概要。
        """,
        metadata={"unit": "光合作用與養分合成", "grade": "國中七年級"}
    ),
    Document(
        page_content="""
【108課綱國中生物 - 呼吸作用重點】
1. 發生場所：主要在細胞內的粒線體進行，植物與動物細胞均會進行。
2. 反應過程：細胞利用氧氣將葡萄糖分解，產生二氧化碳、水，並釋放出能量。
   概要反應式：葡萄糖 + 氧氣 → 二氧化碳 + 水 + 能量。
3. 作用時間：植物與動物無時無刻（白天與夜間）皆持續進行呼吸作用以維持生命。
4. 氣體交換：個體層面的吐納（呼吸運動）與細胞內部的呼吸作用（能量釋放）屬於不同層次。
        """,
        metadata={"unit": "呼吸作用與能量釋放", "grade": "國中七年級"}
    ),
    Document(
        page_content="""
【108課綱國中生物 - 消化與吸收重點】
1. 消化道順序：口腔 → 咽 → 食道 → 胃 → 小腸 → 大腸 → 肛門。
2. 膽汁特徵：肝臟分泌、暫存於膽囊、注入小腸。膽汁不含消化酵素，僅進行物理性乳化脂質（大脂滴變小脂滴）。
3. 主要消化吸收器官：小腸是化學性消化與養分吸收的主要場所，具有絨毛以增加吸收表面積。
4. 大腸功能：主要吸收剩餘水分與形成糞便（排遺）。
        """,
        metadata={"unit": "消化系統與養分吸收", "grade": "國中七年級"}
    ),
    Document(
        page_content="""
【108課綱國中生物 - 植物運輸作用重點】
1. 木質部：位於維管束內側，運輸水分與無機鹽，運輸方向只能「由下往上」（根→莖→葉），由死細胞組成。
2. 韌皮部：位於維管束外側，運輸有機養分（蔗糖/葡萄糖），運輸方向可「雙向運輸」，由活細胞組成。
3. 水分上升主要動力：蒸散作用（葉片氣孔蒸發水分產生的拉力）。保衛細胞控制氣孔開閉。
        """,
        metadata={"unit": "植物物質運輸作用", "grade": "國中七年級"}
    )
]


# ==============================================================================
# 3. 診斷出題引擎類別 (RAG Diagnostic Question Generator Engine)
# ==============================================================================

class BioDiagnosticRAGEngine:
    """國中生物診斷出題 RAG 引擎，具備嚴格課綱邊界與迷思誘答設計"""

    def __init__(self, api_key: Optional[str] = None):
        # 1. 取得 API Key
        self.api_key = api_key or os.getenv("GEMINI_API_KEY")
        if not self.api_key:
            raise ValueError("請設定 GEMINI_API_KEY 環境變數或傳入 api_key 參數！")

        # 2. 初始化 LLM 與 Embeddings (Gemini 2.0 Flash & Gemini Embedding)
        self.llm = ChatGoogleGenerativeAI(
            model="gemini-2.0-flash",
            google_api_key=self.api_key,
            temperature=0.3, # 較低溫度保持課綱精準度
        )
        self.embeddings = GoogleGenerativeAIEmbeddings(
            model="models/text-embedding-004",
            google_api_key=self.api_key
        )

        # 3. 初始化 Pydantic Parser
        self.parser = PydanticOutputParser(pydantic_object=DiagnosticQuestionSchema)

        # 4. 初始化 Vector Store (Chroma)
        self.vector_store = Chroma.from_documents(
            documents=CURRICULUM_KNOWLEDGE_BASE,
            embedding=self.embeddings,
            collection_name="taiwan_108_junior_bio"
        )
        self.retriever = self.vector_store.as_retriever(search_kwargs={"k": 2})

    def _build_system_prompt() -> str:
        return """你是一位精通台灣 108 課綱國中生物學的資深命題專家與診斷評量專家。
你的任務是根據檢索到的「國中生物課綱教材」，設計一道具備「素養情境」與「高誘惑力迷思概念誘答」的單選診斷試題。

【核心原則一：嚴格領域邊界控制 (Strict Scope Guardrails - 負向約束)】
- 題目與選項「絕對禁止」超越國中生物課綱範疇！
- 負向約束禁區（絕對不能出現以下高中生物名詞或機制）：
  1. 絕對禁止出現卡爾文循環 (Calvin cycle) 細節、RuBP、3-PGA、G3P 化合物。
  2. 絕對禁止出現 C3、C4、CAM 植物路徑分析與構造差異。
  3. 絕對禁止出現光系統 I (PSI)、光系統 II (PSII) 或電子傳遞鏈 (ETC) 複合體。
  4. 絕對禁止出現 ATP 具體生成莫耳數計算（如 30/32 ATP 生成算式）。
  5. 絕對禁止出現糖解作用 (Glycolysis)、檸檬酸循環 (TCA cycle) 生化步驟。
  6. 絕對禁止出現消化激素（Gastrin、Secretin、CCK）或壓力流假說、卡氏帶等專有名詞。
- 光合作用僅能涵蓋：「光反應與碳反應（暗反應）之原料（水、CO2）、產物（氧氣、葡萄糖、水）、發生場所（葉綠體）與能量轉變概要」。

【核心原則二：迷思概念誘答設計 (Misconception-Driven Distractor Design)】
- 傳入的常見迷思概念清單中，你必須精準選擇 1 個作為主題標的，並挑選 2~3 個迷思概念設計為題目中的「高誘惑力錯誤選項 (Distractors)」。
- 錯誤選項必須非常貼近國中生常犯的思維誤區，達到優良的評量診斷效果。

【輸出格式需求】
請嚴格輸出符合 Pydantic Schema 的 JSON 格式，包含以下欄位：
- question: 題目內文（包含國中學生探究實驗或日常生活素養情境）
- options: 包含 A, B, C, D 4 個選項的 JSON 物件
- correct_answer: 正確答案（'A', 'B', 'C', 或 'D'）
- targeted_misconception: 本題主要診斷的迷思概念
- explanation: 針對 A, B, C, D 各選項的解析（特別指出錯誤選項分別戳中了哪個迷思概念）
- scope_check: 檢核說明，證實本題完全符合國中課綱且無任何高中生物過載內容

{format_instructions}
"""

    def generate_diagnostic_question(
        self,
        unit_query: str,
        misconception_list: List[str],
        context_style: str = "實驗探究情境"
    ) -> DiagnosticQuestionSchema:
        """
        執行 RAG 檢索並調用 LLM 生成診斷試題
        """
        # Step 1: 向量檢索課綱內容
        retrieved_docs = self.retriever.invoke(unit_query)
        context_text = "\\n\\n".join([doc.page_content for doc in retrieved_docs])

        # Step 2: 建構 Prompt
        system_prompt = self._build_system_prompt()
        prompt_template = ChatPromptTemplate.from_messages([
            ("system", system_prompt),
            ("user", """
【檢索到的 108 國中生物課綱內容】:
{context}

【指定單元/主題】: {unit_query}
【提供之常見迷思概念清單】:
{misconceptions}

【情境風格需求】: {context_style}

請根據上述資料與嚴格邊界限制，生成一道國中生物診斷單選題。
4 個選項中，必須有 2~3 個選項精準對應上述迷思概念清單作為錯誤誘答項！
""")
        ])

        # Step 3: LLM 呼叫與結構化解析
        formatted_prompt = prompt_template.format_prompt(
            context=context_text,
            unit_query=unit_query,
            misconceptions="\\n".join([f"- {m}" for m in misconception_list]),
            context_style=context_style,
            format_instructions=self.parser.get_format_instructions()
        )

        response = self.llm.invoke(formatted_prompt.to_messages())
        
        # Step 4: 解析為 Pydantic 物件
        parsed_result = self.parser.parse(response.content)
        return parsed_result


# ==============================================================================
# 4. 測試執行主程式 (Execution Demo)
# ==============================================================================

if __name__ == "__main__":
    print("=" * 70)
    print("🚀 初始化「台灣國中生物課綱診斷出題引擎 (RAG)」...")
    print("=" * 70)

    # 請確保已設定 GEMINI_API_KEY
    if not os.getenv("GEMINI_API_KEY"):
        print("⚠️ 提示: 請先執行 export GEMINI_API_KEY='你的金鑰'")
        exit(1)

    # 實例化出題引擎
    engine = BioDiagnosticRAGEngine()

    # 定義測試輸入：常見迷思概念清單
    test_unit = "光合作用與養分利用"
    test_misconceptions = [
        "植物夜間只進行呼吸作用，白天只進行光合作用不進行呼吸作用",
        "光合作用的主要目的是幫助人類與動物製造氧氣",
        "暗反應（碳反應）只能在夜間無光環境下發生",
        "光合作用產生的氧氣來自於二氧化碳的分解"
    ]

    print(f"\\n🎯 正在檢索課綱並生成【{test_unit}】診斷試題...")
    question_result = engine.generate_diagnostic_question(
        unit_query=test_unit,
        misconception_list=test_misconceptions,
        context_style="國中生物實驗探究情境（阿明觀察水草光合作用）"
    )

    print("\\n" + "=" * 70)
    print("📝 生成之結構化診斷試題 (Pydantic JSON 輸出):")
    print("=" * 70)
    print(f"【題目內文】:\\n{question_result.question}\\n")
    print("【選項】:")
    for key, val in question_result.options.items():
        print(f"  ({key}) {val}")
    
    print(f"\\n【正確答案】: {question_result.correct_answer}")
    print(f"【主要診斷迷思】: {question_result.targeted_misconception}")
    print(f"\\n【選項誘答解析】:\\n{question_result.explanation}")
    print(f"\\n【國中課綱邊界檢核 (Scope Check)】:\\n{question_result.scope_check}")
    print("=" * 70)
`;
}
