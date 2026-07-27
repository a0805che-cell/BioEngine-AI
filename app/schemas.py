"""BioEngine-AI 診斷出題引擎 - FastAPI Pydantic 資料模型定義.

本模組定義前端與 FastAPI 後端溝通的請求 (Request) 與回應 (Response) 數據結構。
整合 108 國中生物課綱診斷、布魯姆認知分類學 (Bloom's Taxonomy) 與地方永續發展 (Regional Sustainability) 屬性。
"""

from typing import Dict, List, Optional
from pydantic import BaseModel, Field


class QuestionRequest(BaseModel):
    """診斷題目生成請求模型.

    Attributes:
        unit: 指定的 108 國中生物單元主題。
        misconceptions: 目標迷思概念清單。
        context_style: 情境風格 (如: 實驗探究情境、地方永續生態情境)。
        difficulty: 題目難易度 (easy, medium, hard)。
        blooms_level: 布魯姆認知層級 (記憶, 理解, 應用, 分析, 評鑑, 創造)。
        sustainability_topic: 地方永續發展/臺灣特有生態主題。
        custom_prompt: 額外自訂提示語。
    """

    unit: str = Field(default="光合作用與養分合成", description="108國中生物單元")
    misconceptions: List[str] = Field(default_factory=list, description="常見迷思概念清單")
    context_style: str = Field(default="地方永續生態情境", description="題目情境風格")
    difficulty: str = Field(default="medium", description="難易度 (easy, medium, hard)")
    blooms_level: str = Field(default="分析", description="布魯姆認知層級")
    sustainability_topic: Optional[str] = Field(default="日月潭外來種生態平衡", description="地方永續生態主題")
    custom_prompt: str = Field(default="", description="額外自訂提示")


class QuestionOptions(BaseModel):
    """單選題四個選項代號對應內容模型."""

    A: str = Field(..., description="選項 A 內容")
    B: str = Field(..., description="選項 B 內容")
    C: str = Field(..., description="選項 C 內容")
    D: str = Field(..., description="選項 D 內容")


class MisconceptionMapping(BaseModel):
    """各選項對應之迷思概念標籤模型."""

    A: str = Field(default="正確觀念", description="選項 A 對應迷思或正確觀念")
    B: str = Field(default="迷思概念", description="選項 B 對應迷思或正確觀念")
    C: str = Field(default="迷思概念", description="選項 C 對應迷思或正確觀念")
    D: str = Field(default="迷思概念", description="選項 D 對應迷思或正確觀念")


class QuestionData(BaseModel):
    """產出之診斷試題完整模型.

    包含試題內文、選項、正確答案、對應迷思、觀念解析、高中防護邊界檢核、
    布魯姆認知層級與地方永續發展生態主題。
    """

    question: str = Field(..., description="試題內文（包含素養探究情境）")
    options: QuestionOptions = Field(..., description="四個選項內容")
    correct_answer: str = Field(..., description="正確選項代號 (A, B, C, D)")
    targeted_misconception: str = Field(..., description="主要診斷的核心迷思概念")
    explanation: str = Field(..., description="完整觀念解析（隱去選項代號）")
    scope_check: str = Field(..., description="國中課綱邊界與高中防護管控說明")
    misconception_distractor_mapping: MisconceptionMapping = Field(
        ..., description="選項與迷思對照表"
    )
    blooms_level: str = Field(default="分析", description="布魯姆認知階層")
    sustainability_topic: Optional[str] = Field(default=None, description="地方永續生態主題")
    unit: str = Field(default="光合作用與養分合成", description="生物單元")
    difficulty: str = Field(default="medium", description="題目難度")
    retrieved_context: List[str] = Field(default_factory=list, description="RAG 檢索文檔 context")


class QuestionResponse(BaseModel):
    """出題 API 回應外層模型."""

    success: bool = Field(default=True, description="請求是否成功")
    data: QuestionData = Field(..., description="產出之診斷題目數據")
    isFallback: bool = Field(default=False, description="是否使用備用題庫")
    notice: Optional[str] = Field(default=None, description="提示或警告訊息")


class DiagnosisRequest(BaseModel):
    """學生答題診斷請求模型."""

    question: QuestionData = Field(..., description="原始診斷試題物件")
    selectedOption: str = Field(..., description="學生所選擇的選項代號 (A, B, C, D)")


class DiagnosisResponse(BaseModel):
    """學生答題診斷回應模型.

    包含是否正確、診斷出的迷思概念以及蘇格拉底式引導反饋。
    """

    success: bool = Field(default=True, description="請求是否成功")
    isCorrect: bool = Field(..., description="答題是否正確")
    diagnosedMisconception: Optional[str] = Field(None, description="診斷出的迷思概念名稱")
    feedback: str = Field(..., description="蘇格拉底式引導提問與反饋內文")
    blooms_level: Optional[str] = Field(None, description="題目對應之布魯姆認知階層")
