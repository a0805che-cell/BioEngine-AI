import React, { useState } from 'react';
import { DiagnosticQuestion } from '../types';
import { CheckCircle2, AlertTriangle, ShieldCheck, Copy, Check, HelpCircle, Layers, FileJson, Award, Leaf } from 'lucide-react';

interface QuestionCardProps {
  question: DiagnosticQuestion;
  onSendToQuiz?: (question: DiagnosticQuestion) => void;
}

export const QuestionCard: React.FC<QuestionCardProps> = ({ question, onSendToQuiz }) => {
  const [copied, setCopied] = useState(false);
  const [showJson, setShowJson] = useState(false);

  const handleCopyJson = () => {
    navigator.clipboard.writeText(JSON.stringify(question, null, 2));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 sm:p-5 space-y-4 text-slate-800">
      {/* Header Tags & Tools */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 pb-3 border-b border-slate-100">
        <div className="flex flex-wrap items-center gap-2">
          <span className="px-2.5 py-0.5 rounded bg-indigo-50 border border-indigo-200 text-indigo-700 text-xs font-bold">
            {question.unit || '108 國中生物試題'}
          </span>
          {question.blooms_level && (
            <span className="px-2.5 py-0.5 rounded bg-purple-50 border border-purple-200 text-purple-700 text-xs font-bold flex items-center gap-1">
              <Award className="w-3.5 h-3.5 text-purple-600" />
              布魯姆認知：{question.blooms_level}
            </span>
          )}
          {question.sustainability_topic && (
            <span className="px-2.5 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-1">
              <Leaf className="w-3.5 h-3.5 text-emerald-600" />
              永續生態：{question.sustainability_topic}
            </span>
          )}
          <span className="px-2.5 py-0.5 rounded bg-amber-100 border border-amber-200 text-amber-800 text-xs font-bold flex items-center gap-1">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
            🔥 誘答命中：{question.targeted_misconception}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            id="btn-toggle-json"
            onClick={() => setShowJson(!showJson)}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 transition"
          >
            <FileJson className="w-3.5 h-3.5 text-slate-600" />
            {showJson ? '隱藏 JSON' : '檢視 Pydantic JSON'}
          </button>
          <button
            id="btn-copy-question-json"
            onClick={handleCopyJson}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 transition"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? '已複製' : '複製 JSON'}
          </button>
        </div>
      </div>

      {/* JSON Viewer Block */}
      {showJson && (
        <div className="bg-slate-900 p-3.5 rounded-lg border border-slate-800 font-mono text-xs text-emerald-400 overflow-x-auto shadow-inner">
          <div className="text-slate-400 text-[10px] uppercase mb-1 font-sans font-bold tracking-wider">
            // Pydantic DiagnosticQuestion Output Schema (FastAPI)
          </div>
          <pre className="text-[11px] leading-relaxed">{JSON.stringify(question, null, 2)}</pre>
        </div>
      )}

      {/* Question Body */}
      <div>
        <h3 className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
          <HelpCircle className="w-3.5 h-3.5 text-indigo-500" />
          診斷題目內文（108 生態探究與地方永續情境）
        </h3>
        <p className="text-slate-800 text-sm sm:text-base leading-relaxed bg-slate-50 p-3.5 sm:p-4 rounded-lg border border-slate-200 font-bold whitespace-pre-line shadow-sm">
          {question.question}
        </p>
      </div>

      {/* Options */}
      <div>
        <h3 className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
          <Layers className="w-3.5 h-3.5 text-teal-600" />
          選項配置（包含正解與高誘惑力迷思誘答項）
        </h3>

        <div className="grid grid-cols-1 gap-2.5">
          {(['A', 'B', 'C', 'D'] as const).map((key) => {
            const isCorrect = key === question.correct_answer;
            const optionText = question.options[key];
            const mappedMisc = question.misconception_distractor_mapping?.[key];

            return (
              <div
                key={key}
                className={`p-3 rounded-lg border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-2 shadow-sm ${
                  isCorrect
                    ? 'bg-emerald-50/80 border-2 border-emerald-500 text-slate-900'
                    : 'bg-white border-slate-200 hover:border-slate-300 text-slate-800'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  <span
                    className={`w-6 h-6 rounded flex items-center justify-center font-bold text-xs shrink-0 mt-0.5 ${
                      isCorrect
                        ? 'bg-emerald-500 text-white shadow-sm'
                        : 'bg-indigo-50 text-indigo-700 border border-indigo-100'
                    }`}
                  >
                    {key}
                  </span>
                  <span className="text-xs sm:text-sm font-medium leading-normal pt-0.5">{optionText}</span>
                </div>

                <div className="shrink-0 flex items-center gap-2 pl-8 sm:pl-0">
                  {isCorrect ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> 正確解答
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold bg-amber-50 text-amber-800 border border-amber-200">
                      <AlertTriangle className="w-3 h-3 text-amber-600" />
                      {mappedMisc ? `誘陷迷思：${mappedMisc}` : '高誘惑力迷思選項'}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Breakdown and Scope Check */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 border-t border-slate-100 pt-3.5">
        <div className="space-y-1.5">
          <h4 className="text-[11px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
            診斷解析 (EXPLANATION)
          </h4>
          <p className="text-xs text-slate-600 leading-relaxed bg-slate-50 p-3 rounded-lg border border-slate-200 whitespace-pre-line">
            {question.explanation}
          </p>
        </div>

        <div className="space-y-1.5">
          <h4 className="text-[11px] font-bold text-indigo-700 uppercase tracking-wider flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5 text-indigo-600" />
            邊界檢查 (SCOPE CHECK)
          </h4>
          <p className="text-xs text-indigo-900 bg-indigo-50 border border-indigo-100 p-3 rounded-lg font-medium leading-relaxed">
            {question.scope_check}
          </p>
        </div>
      </div>

      {/* Action Button to Quiz mode */}
      {onSendToQuiz && (
        <div className="pt-1 flex justify-end">
          <button
            id="btn-send-to-quiz"
            onClick={() => onSendToQuiz(question)}
            className="flex items-center gap-2 px-4 py-2 rounded-md font-semibold text-xs sm:text-sm bg-indigo-600 hover:bg-indigo-700 text-white shadow transition-colors"
          >
            <span>帶入學生測驗模式試答</span>
            <CheckCircle2 className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
};
