import React, { useState, useEffect } from 'react';
import { DiagnosticQuestion, TeacherSettings, MisconceptionItem } from '../types';
import { CURRICULUM_DOCS, PRESET_MISCONCEPTIONS } from '../data/curriculumData';
import { QuestionCard } from './QuestionCard';
import { Sparkles, ShieldAlert, BookOpen, Layers, Plus, Trash2, Loader2, CheckCircle, RefreshCw, Dices, Fingerprint } from 'lucide-react';

interface QuestionGeneratorTabProps {
  onQuestionGenerated: (q: DiagnosticQuestion) => void;
  onSendToQuiz: (q: DiagnosticQuestion) => void;
  initialQuestion?: DiagnosticQuestion | null;
  currentQuestion?: DiagnosticQuestion | null;
  teacherSettings?: TeacherSettings;
  onUpdateTeacherSettings?: (settings: TeacherSettings) => void;
}

export const QuestionGeneratorTab: React.FC<QuestionGeneratorTabProps> = ({
  onQuestionGenerated,
  onSendToQuiz,
  currentQuestion,
  teacherSettings,
  onUpdateTeacherSettings,
}) => {
  const [selectedUnit, setSelectedUnit] = useState<string>(teacherSettings?.unit || '光合作用與養分合成');
  const [selectedMisconceptions, setSelectedMisconceptions] = useState<string[]>(
    teacherSettings?.misconceptions || [
      '植物夜間只進行呼吸作用，白天只進行光合作用不進行呼吸作用',
      '光合作用的主要目的是幫助人類與動物製造氧氣',
      '光反應在白天發生，暗反應（碳反應）只在夜間發生',
    ]
  );
  const [customMisconceptionInput, setCustomMisconceptionInput] = useState('');
  const [contextStyle, setContextStyle] = useState<'experiment' | 'daily' | 'chart' | 'general'>(
    teacherSettings?.contextStyle || 'experiment'
  );
  const [difficulty, setDifficulty] = useState<'easy' | 'medium' | 'hard'>(teacherSettings?.difficulty || 'medium');
  const [customPrompt, setCustomPrompt] = useState(teacherSettings?.customPrompt || '');
  const [scenarioSeed, setScenarioSeed] = useState<string>(
    () => `SEED-${Math.floor(100000 + Math.random() * 900000)}`
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [previousQuestionTexts, setPreviousQuestionTexts] = useState<string[]>([]);

  // Load RAG Store Misconception Items (including localStorage overrides)
  const [allMisconceptions, setAllMisconceptions] = useState<MisconceptionItem[]>(() => {
    try {
      const saved = localStorage.getItem('bio_rag_misconceptions_v2');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const existingIds = new Set(parsed.map((m: MisconceptionItem) => m.id));
          const missingDefaults = PRESET_MISCONCEPTIONS.filter((m) => !existingIds.has(m.id));
          return [...parsed, ...missingDefaults];
        }
      }
    } catch (e) {
      console.error('Failed to parse saved misconceptions:', e);
    }
    return PRESET_MISCONCEPTIONS;
  });

  useEffect(() => {
    try {
      const saved = localStorage.getItem('bio_rag_misconceptions_v2');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const existingIds = new Set(parsed.map((m: MisconceptionItem) => m.id));
          const missingDefaults = PRESET_MISCONCEPTIONS.filter((m) => !existingIds.has(m.id));
          setAllMisconceptions([...parsed, ...missingDefaults]);
        }
      }
    } catch (e) {
      console.error(e);
    }
  }, [selectedUnit]);

  const handleRefreshSeed = () => {
    setScenarioSeed(`SEED-${Math.floor(100000 + Math.random() * 900000)}`);
  };

  const currentDoc = CURRICULUM_DOCS.find((d) => d.unit === selectedUnit) || CURRICULUM_DOCS[0];
  const unitMisconceptions = allMisconceptions.filter((m) => m.unit === selectedUnit);

  const syncTeacherSettings = (overrides: Partial<TeacherSettings>) => {
    if (onUpdateTeacherSettings) {
      onUpdateTeacherSettings({
        unit: overrides.unit ?? selectedUnit,
        misconceptions: overrides.misconceptions ?? selectedMisconceptions,
        contextStyle: overrides.contextStyle ?? contextStyle,
        difficulty: overrides.difficulty ?? difficulty,
        customPrompt: overrides.customPrompt ?? customPrompt,
      });
    }
  };

  const handleUnitChange = (unit: string) => {
    setSelectedUnit(unit);
    const newDocMisconceptions = allMisconceptions.filter((m) => m.unit === unit).map((m) => m.concept);
    const nextMisconceptions = newDocMisconceptions.slice(0, 3);
    setSelectedMisconceptions(nextMisconceptions);
    syncTeacherSettings({ unit, misconceptions: nextMisconceptions });
  };

  const toggleMisconception = (concept: string) => {
    let next: string[];
    if (selectedMisconceptions.includes(concept)) {
      next = selectedMisconceptions.filter((c) => c !== concept);
    } else {
      next = [...selectedMisconceptions, concept];
    }
    setSelectedMisconceptions(next);
    syncTeacherSettings({ misconceptions: next });
  };

  const handleAddCustomMisconception = () => {
    if (customMisconceptionInput.trim()) {
      const conceptText = customMisconceptionInput.trim();
      if (!selectedMisconceptions.includes(conceptText)) {
        const next = [...selectedMisconceptions, conceptText];
        setSelectedMisconceptions(next);
        syncTeacherSettings({ misconceptions: next });
      }

      if (!allMisconceptions.some((m) => m.concept === conceptText)) {
        const newMisc: MisconceptionItem = {
          id: `custom_${Date.now()}`,
          unit: selectedUnit,
          concept: conceptText,
          description: '由教師於出題控制台自訂新增之目標迷思概念',
          correct_concept: '對應此自訂迷思的精準診斷與導正觀念',
        };
        setAllMisconceptions((prev) => [newMisc, ...prev]);
      }
      setCustomMisconceptionInput('');
    }
  };


  const handleGenerate = async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/generate-question', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          unit: selectedUnit,
          misconceptions: selectedMisconceptions,
          context_style:
            contextStyle === 'experiment'
              ? '國中生物探究實驗情境（如葉片澱粉測試、水草冒泡）'
              : contextStyle === 'daily'
              ? '日常生活與農業現象素養情境'
              : contextStyle === 'chart'
              ? '圖表數據分析與對照組實驗探究'
              : '國中生常見生活觀察',
          difficulty,
          custom_prompt: customPrompt,
          scenario_seed: scenarioSeed,
          previous_questions: previousQuestionTexts.slice(-5),
        }),
      });

      const resData = await response.json();
      if (resData.success && resData.data) {
        if (resData.data.question) {
          setPreviousQuestionTexts((prev) => [...prev.slice(-10), resData.data.question]);
        }
        // Auto-refresh scenario seed for next turn
        setScenarioSeed(`SEED-${Math.floor(100000 + Math.random() * 900000)}`);
        onQuestionGenerated(resData.data);
      } else {
        const errorMsg =
          typeof resData.error === 'string' && (resData.error.includes('{') || resData.error.includes('quota'))
            ? '系統 AI 流量較高，請重試或切換單元產出診斷試題。'
            : resData.error || '生成題目失敗，請重試';
        setError(errorMsg);
      }
    } catch (err: any) {
      console.error(err);
      setError('網絡請求發生異常，請重試');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Intro Header Banner */}
      <div className="bg-white border border-slate-200 p-4 sm:p-5 rounded-xl shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1 max-w-4xl">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200 text-xs font-bold">
              <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
              RAG + Pydantic 結構化診斷出題引擎
            </span>
            <span className="text-xs text-slate-400 font-medium hidden sm:inline">• 108 國中生物課綱</span>
          </div>
          <h2 className="text-lg font-bold text-slate-800 tracking-tight">
            國中生物診斷出題與迷思誘答設計
          </h2>
          <p className="text-slate-600 text-xs leading-relaxed">
            系統結合 RAG 檢索 108 國中生物課綱知識庫，強制輸入常見迷思概念以生成 2~3 個精準誘答選項 (Distractors)，並搭配嚴格邊界負向約束 (Guardrails)，絕不出高中生物範疇。
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left Column: Controls */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 shadow-sm space-y-4">
            <h3 className="text-xs font-bold text-slate-800 flex items-center gap-2 border-b border-slate-100 pb-2.5 uppercase tracking-wider">
              <BookOpen className="w-4 h-4 text-indigo-600" />
              1. 選擇 108 課綱單元
            </h3>

            {/* Unit Picker */}
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                國中生物單元
              </label>
              <select
                id="select-unit"
                value={selectedUnit}
                onChange={(e) => handleUnitChange(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs sm:text-sm font-semibold text-slate-800 focus:outline-none focus:border-indigo-500 transition"
              >
                {CURRICULUM_DOCS.map((doc) => (
                  <option key={doc.id} value={doc.unit}>
                    {doc.unit}
                  </option>
                ))}
              </select>
            </div>

            {/* Guardrail Constraints Warning Box */}
            <div className="bg-amber-50 border border-amber-200 p-3 rounded-lg space-y-1.5 text-xs">
              <div className="flex items-center gap-1.5 font-bold text-amber-800">
                <ShieldAlert className="w-4 h-4 shrink-0 text-amber-600" />
                <span>此單元嚴格負向約束 (Guardrails Constraints):</span>
              </div>
              <ul className="list-disc list-inside text-amber-900/80 space-y-0.5 font-mono text-[11px]">
                {currentDoc.senior_high_prohibited_topics.slice(0, 3).map((topic, idx) => (
                  <li key={idx}>{topic}</li>
                ))}
              </ul>
            </div>

            {/* Misconceptions Selector */}
            <div className="space-y-2.5 pt-1">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-slate-800 flex items-center gap-2 uppercase tracking-wider">
                  <Layers className="w-4 h-4 text-teal-600" />
                  2. 設定目標常見迷思概念清單 (RAG 迷思與診斷對照)
                </h3>
                <span className="text-xs text-slate-500 font-medium">已選 {selectedMisconceptions.length} 項</span>
              </div>

              {/* RAG Misconceptions & Diagnostics Contrast Cards */}
              <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                {unitMisconceptions.length === 0 ? (
                  <div className="p-4 text-center text-slate-400 text-xs italic bg-slate-50 rounded-xl border border-dashed border-slate-200">
                    此單元尚無預設迷思概念，您可於下方輸入欄位自訂新增
                  </div>
                ) : (
                  unitMisconceptions.map((item) => {
                    const isChecked = selectedMisconceptions.includes(item.concept);
                    return (
                      <div
                        key={item.id}
                        onClick={() => toggleMisconception(item.concept)}
                        className={`w-full text-left p-3 rounded-xl border text-xs transition cursor-pointer space-y-2 ${
                          isChecked
                            ? 'bg-emerald-50/90 border-emerald-300 text-emerald-950 shadow-xs'
                            : 'bg-slate-50/80 border-slate-200 text-slate-700 hover:border-slate-300 hover:bg-slate-100/60'
                        }`}
                      >
                        <div className="flex items-start gap-2">
                          <span
                            className={`w-4 h-4 rounded mt-0.5 flex items-center justify-center border shrink-0 transition ${
                              isChecked
                                ? 'bg-emerald-600 border-emerald-600 text-white'
                                : 'border-slate-300 bg-white'
                            }`}
                          >
                            {isChecked && <CheckCircle className="w-3.5 h-3.5" />}
                          </span>
                          <span className="font-bold text-slate-900 leading-snug flex-1 flex items-start gap-1">
                            <span className="text-red-500 font-bold shrink-0">❌ 迷思：</span>
                            <span>{item.concept}</span>
                          </span>
                        </div>

                        {item.description && (
                          <div className="ml-6 text-slate-600 text-[11px] leading-relaxed bg-white/80 p-2 rounded-lg border border-slate-200/70">
                            <span className="font-semibold text-slate-700">💡 迷思說明：</span>
                            {item.description}
                          </div>
                        )}

                        {item.correct_concept && (
                          <div className="ml-6 text-emerald-800 text-[11px] font-medium leading-relaxed bg-emerald-100/60 p-2 rounded-lg border border-emerald-200/80 flex items-start gap-1">
                            <span className="shrink-0 text-emerald-700 font-bold">✅ 診斷對照（正確觀念）：</span>
                            <span>{item.correct_concept}</span>
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>

              {/* Custom Misconception Input */}
              <div className="flex gap-2 pt-0.5">
                <input
                  type="text"
                  placeholder="自訂迷思概念 (如：植物吸水靠根壓)..."
                  value={customMisconceptionInput}
                  onChange={(e) => setCustomMisconceptionInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleAddCustomMisconception()}
                  className="flex-1 bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs text-slate-800 focus:outline-none focus:border-indigo-500"
                />
                <button
                  id="btn-add-custom-misconception"
                  onClick={handleAddCustomMisconception}
                  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-700 rounded-lg text-xs font-semibold transition flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" /> 新增
                </button>
              </div>

              {/* Active Misconception Chips */}
              {selectedMisconceptions.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {selectedMisconceptions.map((c, i) => (
                    <span
                      key={i}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 text-[11px] font-medium"
                    >
                      <span>{c}</span>
                      <button
                        type="button"
                        onClick={() => toggleMisconception(c)}
                        className="hover:text-red-600"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Context Style & Difficulty */}
            <div className="space-y-3 pt-1">
              <div>
                <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
                  素養情境風格
                </label>
                <select
                  id="select-context-style"
                  value={contextStyle}
                  onChange={(e: any) => {
                    const val = e.target.value;
                    setContextStyle(val);
                    syncTeacherSettings({ contextStyle: val });
                  }}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-800 focus:outline-none focus:border-indigo-500"
                >
                  <option value="experiment">國中生物探究實驗 (對照組、變因控制與數據)</option>
                  <option value="daily">日常生活現象應用 (生活觀察、農業與健康議題)</option>
                  <option value="chart">圖表對照數據分析 (24h氣體感測與生理曲線)</option>
                </select>
              </div>

              {/* Enhanced Interactive Difficulty Selector with Progression */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                    3. 試題難易度控制 (循序漸進)
                  </label>
                  <span className="text-[10px] text-indigo-600 font-bold bg-indigo-50 px-2 py-0.5 rounded border border-indigo-100">
                    目前：{difficulty === 'easy' ? '🟢 簡單' : difficulty === 'medium' ? '🟡 中等' : '🔴 困難'}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  {/* Easy Card */}
                  <button
                    id="btn-diff-easy"
                    type="button"
                    onClick={() => {
                      setDifficulty('easy');
                      syncTeacherSettings({ difficulty: 'easy' });
                    }}
                    className={`p-2.5 rounded-lg border text-left transition relative flex flex-col justify-between ${
                      difficulty === 'easy'
                        ? 'bg-emerald-50 border-emerald-400 text-emerald-950 ring-2 ring-emerald-400/30 shadow-sm'
                        : 'bg-slate-50 border-slate-200 text-slate-600 hover:border-slate-300 hover:bg-slate-100/80'
                    }`}
                  >
                    <div className="flex items-center justify-between w-full mb-1">
                      <span className="font-bold text-xs flex items-center gap-1">
                        <span>🟢</span> 簡單
                      </span>
                      <span className="text-[9px] font-mono font-bold uppercase px-1 py-0.2 rounded bg-emerald-100 text-emerald-800">
                        Easy
                      </span>
                    </div>
                    <p className="text-[10px] text-slate-500 leading-tight font-medium">
                      108 課綱基本概念記憶與辨析，題幹直接明確。
                    </p>
                  </button>

                  {/* Medium Card */}
                  <button
                    id="btn-diff-medium"
                    type="button"
                    onClick={() => {
                      setDifficulty('medium');
                      syncTeacherSettings({ difficulty: 'medium' });
                    }}
                    className={`p-2.5 rounded-lg border text-left transition relative flex flex-col justify-between ${
                      difficulty === 'medium'
                        ? 'bg-amber-50 border-amber-400 text-amber-950 ring-2 ring-amber-400/30 shadow-sm'
                        : 'bg-slate-50 border-slate-200 text-slate-600 hover:border-slate-300 hover:bg-slate-100/80'
                    }`}
                  >
                    <div className="flex items-center justify-between w-full mb-1">
                      <span className="font-bold text-xs flex items-center gap-1">
                        <span>🟡</span> 中等
                      </span>
                      <span className="text-[9px] font-mono font-bold uppercase px-1 py-0.2 rounded bg-amber-100 text-amber-800">
                        Medium
                      </span>
                    </div>
                    <p className="text-[10px] text-slate-500 leading-tight font-medium">
                      對照實驗探究、圖表數據分析與日常生活情境。
                    </p>
                  </button>

                  {/* Hard Card */}
                  <button
                    id="btn-diff-hard"
                    type="button"
                    onClick={() => {
                      setDifficulty('hard');
                      syncTeacherSettings({ difficulty: 'hard' });
                    }}
                    className={`p-2.5 rounded-lg border text-left transition relative flex flex-col justify-between ${
                      difficulty === 'hard'
                        ? 'bg-rose-50 border-rose-400 text-rose-950 ring-2 ring-rose-400/30 shadow-sm'
                        : 'bg-slate-50 border-slate-200 text-slate-600 hover:border-slate-300 hover:bg-slate-100/80'
                    }`}
                  >
                    <div className="flex items-center justify-between w-full mb-1">
                      <span className="font-bold text-xs flex items-center gap-1">
                        <span>🔴</span> 困難
                      </span>
                      <span className="text-[9px] font-mono font-bold uppercase px-1 py-0.2 rounded bg-rose-100 text-rose-800">
                        Hard
                      </span>
                    </div>
                    <p className="text-[10px] text-slate-500 leading-tight font-medium">
                      多變因綜合分析、生態衝擊評鑑與深度誘答迷思。
                    </p>
                  </button>
                </div>
              </div>
            </div>

            {/* Custom Extra Prompt */}
            <div>
              <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
                補充命題指示 (選填)
              </label>
              <textarea
                id="input-custom-prompt"
                rows={2}
                placeholder="例如：請以『小明用黑紙片遮蓋葉片測試澱粉』為情境題幹..."
                value={customPrompt}
                onChange={(e) => {
                  const val = e.target.value;
                  setCustomPrompt(val);
                  syncTeacherSettings({ customPrompt: val });
                }}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-xs text-slate-800 focus:outline-none focus:border-indigo-500 resize-none"
              />
            </div>

            {/* Unique Scenario Seed Setting */}
            <div className="bg-indigo-50/70 border border-indigo-200/80 p-3 rounded-lg space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 font-bold text-indigo-900 text-xs">
                  <Fingerprint className="w-4 h-4 text-indigo-600 shrink-0" />
                  <span>獨一無二情境種子 (Unique Scenario Seed)</span>
                </div>
                <span className="px-2 py-0.5 rounded bg-indigo-100 text-indigo-800 border border-indigo-200 text-[10px] font-bold">
                  防重機制 ON
                </span>
              </div>

              <div className="flex items-center gap-2">
                <div className="flex-1 bg-white border border-indigo-200 rounded-md px-2.5 py-1.5 font-mono text-xs font-bold text-indigo-950 flex items-center justify-between shadow-inner">
                  <span>{scenarioSeed}</span>
                  <Dices className="w-3.5 h-3.5 text-indigo-500 opacity-80" />
                </div>
                <button
                  id="btn-refresh-scenario-seed"
                  type="button"
                  onClick={handleRefreshSeed}
                  className="px-2.5 py-1.5 bg-white hover:bg-indigo-50 border border-indigo-300 text-indigo-700 rounded-md text-xs font-bold transition flex items-center gap-1 shrink-0 shadow-sm"
                  title="刷新情境種子，確保產生全新視角的試題"
                >
                  <RefreshCw className="w-3.5 h-3.5 text-indigo-600" />
                  <span>換種子</span>
                </button>
              </div>

              <p className="text-[11px] text-indigo-900/70 leading-relaxed font-medium">
                每次點擊出題會自動帶入動態情境種子，結合 RAG 產生全新的人物角色、實驗步驟與觀察數據，確保每題內容完全獨一無二。
              </p>
            </div>


            {/* Generate Action Button */}
            <button
              id="btn-generate-question"
              onClick={handleGenerate}
              disabled={loading}
              className={`w-full py-3 px-4 rounded-md font-bold text-sm flex items-center justify-center gap-2 shadow transition-colors ${
                loading
                  ? 'bg-slate-300 text-slate-600 cursor-not-allowed'
                  : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-md active:scale-[0.99]'
              }`}
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-white" />
                  <span>檢索 108 課綱並生成診斷試題中...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>生成國中生物診斷試題 (Pydantic JSON)</span>
                </>
              )}
            </button>

            {error && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700">
                {error}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Output */}
        <div className="lg:col-span-7">
          {currentQuestion ? (
            <QuestionCard question={currentQuestion} onSendToQuiz={onSendToQuiz} />
          ) : (
            <div className="bg-white border border-dashed border-slate-300 rounded-xl p-8 text-center space-y-3 shadow-sm h-full flex flex-col justify-center items-center min-h-[380px]">
              <div className="w-14 h-14 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 mb-1">
                <Sparkles className="w-7 h-7" />
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-bold text-slate-800">尚未生成診斷試題</h3>
                <p className="text-slate-500 text-xs sm:text-sm max-w-md mx-auto leading-relaxed">
                  請在左側設定 108 課綱單元與目標迷思概念，點擊「生成國中生物診斷試題」即可產出具備高誘惑力錯誤選項的診斷題目。
                </p>
              </div>

              <button
                id="btn-quick-demo"
                onClick={handleGenerate}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-md text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200 hover:bg-indigo-100 transition mt-2"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                一鍵試用【光合作用迷思診斷範例】
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

