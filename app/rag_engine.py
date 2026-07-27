"""108 國中生物 RAG 知識檢索與負向約束過濾引擎.

本模組負責：
1. 根據查詢單元檢索符合 108 課綱邊界之內容文檔。
2. 組合檢索脈絡 (Context)，傳遞給 Gemini AI 生成模型。
3. 執行高中生物過載知識之負向約束 (Guardrails) 檢核。
"""

from typing import List, Dict, Any
from app.curriculum import CURRICULUM_DOCS, REGIONAL_SUSTAINABILITY_TOPICS


def retrieve_relevant_docs(unit: str, sustainability_topic: str = "") -> str:
    """根據單元與地方永續主題檢索相關之 108 課綱知識文檔.

    Args:
        unit: 108 國中生物單元名稱。
        sustainability_topic: 地方永續發展主題名稱（選填）。

    Returns:
        組合後包含國中邊界與高中禁止過載範疇的 Context 字串。
    """
    matched_docs: List[Dict[str, Any]] = [
        doc for doc in CURRICULUM_DOCS
        if unit in doc["unit"] or doc["unit"] in unit or unit in doc["content"]
    ]

    docs_to_use = matched_docs if len(matched_docs) > 0 else CURRICULUM_DOCS

    formatted_context_list: List[str] = []
    for doc in docs_to_use:
        junior_boundaries = "\n".join([f"- {b}" for b in doc["junior_high_boundaries"]])
        senior_prohibited = "\n".join([f"- {p}" for b in doc["senior_high_prohibited_topics"]])

        snippet = (
            f"【單元: {doc['unit']} | 標題: {doc['title']}】\n"
            f"{doc['content']}\n\n"
            f"[108 國中生物範疇重點]:\n{junior_boundaries}\n\n"
            f"[高中生物禁止過載範疇 (Negative Constraints 嚴禁出現)]:\n{senior_prohibited}\n"
        )
        formatted_context_list.append(snippet)

    # 檢索是否有對應的地方永續生態主題背景
    sust_context = ""
    if sustainability_topic:
        matched_sust = [
            st for st in REGIONAL_SUSTAINABILITY_TOPICS
            if st["topic"] == sustainability_topic or st["unit"] == unit
        ]
        if matched_sust:
            sust_info = matched_sust[0]
            sust_context = (
                f"\n=====================\n"
                f"【地方永續生態特別情境案例】:\n"
                f"- 主題: {sust_info['topic']}\n"
                f"- 情境描述: {sust_info['context']}\n"
            )

    return "\n=====================\n".join(formatted_context_list) + sust_context


def check_scope_guardrails(text: str) -> bool:
    """簡化邊界檢查函數，檢測內文是否包含高中禁止名詞.

    Args:
        text: 待檢測之試題或解析文字。

    Returns:
        若包含高中過載名詞返回 False (過濾失敗)，否則返回 True (符合國中邊界)。
    """
    prohibited_keywords: List[str] = [
        "RuBP", "3-PGA", "G3P", "Calvin cycle", "卡爾文循環",
        "PSI", "PSII", "光系統", "電子傳遞鏈", "ATP 莫耳",
        "糖解作用", "Glycolysis", "檸檬酸循環", "TCA cycle",
        "促胃液素", "Gastrin", "Secretin", "CCK", "壓力流假說", "卡氏帶"
    ]

    for kw in prohibited_keywords:
        if kw.lower() in text.lower():
            return False
    return True
