import React, { useState } from 'react';
import { DiagnosticQuestion, TeacherSettings } from '../types';
import { CURRICULUM_DOCS, PRESET_MISCONCEPTIONS, BLOOMS_TAXONOMY_MAP, REGIONAL_SUSTAINABILITY_TOPICS } from '../data/curriculumData';
import { QuestionCard } from './QuestionCard';
import { Sparkles, ShieldAlert, BookOpen, Layers, Plus, Trash2, Loader2, CheckCircle, RefreshCw, Award, Leaf } from 'lucide-react';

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
  const [contextStyle, setContextStyle] = useState<'experiment' | 'daily' | 'chart' | 'sustainability' | 'general'>(
    teacherSettings?.contextStyle || 'sustainability'
  );
  const [difficulty, setDifficulty] = useState<'easy' | 'medium' | 'hard'>(teacherSettings?.difficulty || 'medium');
  const [bloomsLevel, setBloomsLevel] = useState<string>(teacherSettings?.bloomsLevel || '分析');
  const [sustainabilityTopic, setSustainabilityTopic] = useState<string>(
    teacherSettings?.sustainabilityTopic || '日月潭外來種生態平衡'
  );
  const [customPrompt, setCustomPrompt] = useState(teacherSettings?.customPrompt || '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const currentDoc = CURRICULUM_DOCS.find((d) => d.unit === selectedUnit) || CURRICULUM_DOCS[0];
  const unitMisconceptions = PRESET_MISCONCEPTIONS.filter((m) => m.unit === selectedUnit);

  const syncTeacherSettings = (overrides: Partial<TeacherSettings>) => {
    if (onUpdateTeacherSettings) {
      onUpdateTeacherSettings({
        unit: overrides.unit ?? selectedUnit,
        misconceptions: overrides.misconceptions ?? selectedMisconceptions,
        contextStyle: overrides.contextStyle ?? contextStyle,
        difficulty: overrides.difficulty ?? difficulty,
        bloomsLevel: overrides.bloomsLevel ?? bloomsLevel,
        sustainabilityTopic: overrides.sustainabilityTopic ?? sustainabilityTopic,
        customPrompt: overrides.customPrompt ?? customPrompt,
      });
    }
  };

  const handleUnitChange = (unit: string) => {
    setSelectedUnit(unit);
    const newDocMisconceptions = PRESET_MISCONCEPTIONS.filter((m) => m.unit === unit).map((m) => m.concept);
    const nextMisconceptions = newDocMisconceptions.slice(0, 3);
    setSelectedMisconceptions(nextMisconceptions);

    // 同步預設地方永續主題
    const defaultSust = REGIONAL_SUSTAINABILITY_TOPICS.find((st) => st.unit === unit);
    if (defaultSust) {
      setSustainabilityTopic(defaultSust.topic);
    }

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
      if (!selectedMisconceptions.includes(customMisconceptionInput.trim())) {
        const next = [...selectedMisconceptions, customMisconceptionInput.trim()];
        setSelectedMisconceptions(next);
        syncTeacherSettings({ misconceptions: next });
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
            contextStyle === 'sustainability'
              ? `臺灣地方永續生態探究情境（${sustainabilityTopic}）`
              : contextStyle === 'experiment'
              ? '國中生物探究實驗情境（對照組與控制變因）'
              : contextStyle === 'daily'
              ? '日常生活與農業生態現象應用'
              : '圖表數據對照分析',
          difficulty,
          blooms_level: bloomsLevel,
          sustainability_topic: sustainabilityTopic,
          custom_prompt: customPrompt,
        }),
      });

      const resData = await response.json();
      if (resData.success && resData.data) {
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
              RAG + Bloom's Taxonomy + 地方永續診斷出題引擎
            </span>
            <span className="text-xs text-slate-400 font-medium hidden sm:inline">• 108 國中生物課綱</span>
          </div>
          <h2 className="text-lg font-bold text-slate-800 tracking-tight">
            國中生物診斷出題（每題獨特 / 簡單至困難 / 基礎觀念與迷思誘答）
          </h2>
          <p className="text-slate-600 text-xs leading-relaxed">
            系統嚴格控制每題內容獨特性，支援從【簡單】基礎辨析到【困難】地方永續生態評鑑之階層。每題皆包含 108 課綱正解基礎概念與高誘惑力迷思誘答。
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left Column: Controls */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 shadow-sm space-y-4">
            <h3 className="text-xs font-bold text-slate-800 flex items-center gap-2 border-b border-slate-100 pb-2.5 uppercase tracking-wider">
              <BookOpen className="w-4 h-4 text-indigo-600" />
              1. 選擇 108 課綱單元與難易度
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

            {/* Difficulty Scaling Selector */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
                  試題難易度 (從簡單到困難)
                </label>
                <select
                  id="select-difficulty"
                  value={difficulty}
                  onChange={(e: any) => {
                    const val = e.target.value;
                    setDifficulty(val);
                    syncTeacherSettings({ difficulty: val });
                  }}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-bold text-slate-800 focus:outline-none focus:border-indigo-500"
                >
                  <option value="easy">🟢 簡單 (Easy - 基礎概念辨析)</option>
                  <option value="medium">🟡 中等 (Medium - 實驗探究應用)</option>
                  <option value="hard">🔴 困難 (Hard - 多變因永續評鑑)</option>
                </select>
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1 flex items-center gap-1">
                  <Award className="w-3.5 h-3.5 text-purple-600" /> 布魯姆認知階層
                </label>
                <select
                  id="select-blooms-level"
                  value={bloomsLevel}
                  onChange={(e) => {
                    const val = e.target.value;
                    setBloomsLevel(val);
                    syncTeacherSettings({ bloomsLevel: val });
                  }}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-bold text-purple-900 focus:outline-none focus:border-purple-500"
                >
                  {Object.keys(BLOOMS_TAXONOMY_MAP).map((lvl) => (
                    <option key={lvl} value={lvl}>
                      {lvl} ({BLOOMS_TAXONOMY_MAP[lvl].substring(0, 10)}...)
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Regional Sustainability Selector */}
            <div>
              <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1 flex items-center gap-1">
                <Leaf className="w-3.5 h-3.5 text-emerald-600" /> 地方永續發展與生態探究主題
              </label>
              <select
                id="select-sustainability-topic"
                value={sustainabilityTopic}
                onChange={(e) => {
                  const val = e.target.value;
                  setSustainabilityTopic(val);
                  syncTeacherSettings({ sustainabilityTopic: val });
                }}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-bold text-emerald-900 focus:outline-none focus:border-emerald-500"
              >
                {REGIONAL_SUSTAINABILITY_TOPICS.map((st) => (
                  <option key={st.id} value={st.topic}>
                    🌿 {st.topic} ({st.unit})
                  </option>
                ))}
              </select>
            </div>

            {/* Guardrail Constraints Warning Box */}
            <div className="bg-amber-50 border border-amber-200 p-3 rounded-lg space-y-1.5 text-xs">
              <div className="flex items-center gap-1.5 font-bold text-amber-800">
                <ShieldAlert className="w-4 h-4 shrink-0 text-amber-600" />
                <span>負向約束 (Guardrails Constraints 嚴禁高中過載內容):</span>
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
                  2. 目標迷思概念誘答設計
                </h3>
                <span className="text-xs text-slate-500 font-medium">已選 {selectedMisconceptions.length} 項</span>
              </div>

              {/* Preset Checklist */}
              <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
                {unitMisconceptions.map((item) => {
                  const isChecked = selectedMisconceptions.includes(item.concept);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => toggleMisconception(item.concept)}
                      className={`w-full text-left p-2.5 rounded-lg border text-xs font-medium transition flex items-start gap-2 ${
                        isChecked
                          ? 'bg-emerald-50 border-emerald-300 text-emerald-900 font-semibold'
                          : 'bg-slate-50 border-slate-200 text-slate-600 hover:border-slate-300'
                      }`}
                    >
                      <span
                        className={`w-4 h-4 rounded mt-0.5 flex items-center justify-center border shrink-0 ${
                          isChecked
                            ? 'bg-emerald-600 border-emerald-600 text-white'
                            : 'border-slate-300 bg-white'
                        }`}
                      >
                        {isChecked && <CheckCircle className="w-3.5 h-3.5" />}
                      </span>
                      <span className="leading-snug">{item.concept}</span>
                    </button>
                  );
                })}
              </div>

              {/* Custom Misconception Input */}
              <div className="flex gap-2 pt-0.5">
                <input
                  type="text"
                  placeholder="自訂迷思概念..."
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
            </div>

            {/* Context Style Choice */}
            <div>
              <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
                情境類型設定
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
                <option value="sustainability">🌱 臺灣地方永續生態與生物多樣性</option>
                <option value="experiment">🧪 國中生物探究對照實驗</option>
                <option value="daily">🏡 日常生活觀察與農業應用</option>
                <option value="chart">📊 數據圖表對照分析</option>
              </select>
            </div>

            {/* Custom Extra Prompt */}
            <div>
              <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
                補充命題指示 (選填)
              </label>
              <textarea
                id="input-custom-prompt"
                rows={2}
                placeholder="例如：請著重引導學生區分呼吸作用與氣體吐納之差異..."
                value={customPrompt}
                onChange={(e) => {
                  const val = e.target.value;
                  setCustomPrompt(val);
                  syncTeacherSettings({ customPrompt: val });
                }}
                className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-xs text-slate-800 focus:outline-none focus:border-indigo-500 resize-none"
              />
            </div>

            {/* Generate Action Button */}
            <div className="space-y-2 pt-1">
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
                    <span>生成【{difficulty.toUpperCase()} 難度】獨特診斷試題中...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    <span>生成獨特診斷試題 (Pydantic JSON)</span>
                  </>
                )}
              </button>

              {currentQuestion && (
                <button
                  onClick={handleGenerate}
                  disabled={loading}
                  className="w-full py-2 px-3 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 rounded-md font-bold text-xs flex items-center justify-center gap-1.5 transition"
                >
                  <RefreshCw className="w-3.5 h-3.5 text-emerald-600" />
                  <span>再生成一題全新獨特試題 (不重複情境)</span>
                </button>
              )}
            </div>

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
                  請在左側選擇 108 課綱單元、難易度 (簡單/中等/困難) 及目標迷思概念，系統將產出完全獨特且包含「基礎概念正解」與「迷思概念誘答」的診斷試題。
                </p>
              </div>

              <button
                id="btn-quick-demo"
                onClick={handleGenerate}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-md text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200 hover:bg-indigo-100 transition mt-2"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                一鍵生成【難易度：中等 - 獨特診斷範例】
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
