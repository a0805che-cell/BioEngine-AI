import React, { useState } from 'react';
import { CURRICULUM_DOCS, PRESET_MISCONCEPTIONS } from '../data/curriculumData';
import { BookOpen, ShieldAlert, CheckCircle2, Search, Layers, Database } from 'lucide-react';

export const KnowledgeBaseTab: React.FC = () => {
  const [selectedUnit, setSelectedUnit] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const filteredDocs = CURRICULUM_DOCS.filter(
    (d) => selectedUnit === 'all' || d.unit === selectedUnit
  );

  const filteredMisconceptions = PRESET_MISCONCEPTIONS.filter(
    (m) =>
      (selectedUnit === 'all' || m.unit === selectedUnit) &&
      (m.concept.includes(searchQuery) || m.description.includes(searchQuery) || m.unit.includes(searchQuery))
  );

  return (
    <div className="space-y-6">
      {/* Search and Unit Filter Banner */}
      <div className="bg-white border border-slate-200 p-6 rounded-xl shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
            <Database className="w-5 h-5 text-indigo-600" />
            108 國中生物知識庫與迷思概念資料庫 (RAG Store)
          </h2>
          <p className="text-slate-500 text-xs sm:text-sm mt-1">
            包含 108 課綱正向範疇、高中負向約束邊界 (Guardrails) 以及國中生常見迷思概念庫。
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-center gap-3">
          {/* Unit selector */}
          <select
            id="kb-unit-filter"
            value={selectedUnit}
            onChange={(e) => setSelectedUnit(e.target.value)}
            className="w-full sm:w-auto bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:border-indigo-500"
          >
            <option value="all">所有生物單元</option>
            {CURRICULUM_DOCS.map((doc) => (
              <option key={doc.id} value={doc.unit}>
                {doc.unit}
              </option>
            ))}
          </select>

          {/* Search box */}
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="搜尋迷思概念..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-lg pl-9 pr-3 py-2 text-xs font-medium text-slate-800 focus:outline-none focus:border-indigo-500"
            />
          </div>
        </div>
      </div>

      {/* Curriculum Documents Section */}
      <div className="space-y-4">
        <h3 className="text-sm font-bold text-slate-500 uppercase tracking-wider flex items-center gap-2">
          <BookOpen className="w-4 h-4 text-indigo-600" />
          課綱知識庫檢索文件 (Vector RAG Documents)
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filteredDocs.map((doc) => (
            <div
              key={doc.id}
              className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-4 flex flex-col justify-between"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="px-2.5 py-1 rounded bg-indigo-50 border border-indigo-200 text-indigo-700 text-xs font-bold">
                    {doc.unit}
                  </span>
                  <span className="text-[11px] text-slate-400 font-mono">ID: {doc.id}</span>
                </div>

                <h4 className="text-base font-bold text-slate-800">{doc.title}</h4>

                <div className="text-slate-700 text-xs leading-relaxed bg-slate-50 p-3.5 rounded-lg border border-dashed border-slate-300 font-sans whitespace-pre-line">
                  「{doc.content}」
                </div>
              </div>

              <div className="grid grid-cols-1 gap-2 pt-2 border-t border-slate-100 text-xs">
                {/* Junior High Scope */}
                <div className="bg-indigo-50/80 p-3 rounded-lg border border-indigo-100">
                  <span className="font-bold text-indigo-800 block mb-1 flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5 text-indigo-600" /> 國中課綱正向範疇:
                  </span>
                  <ul className="list-disc list-inside text-indigo-900/90 space-y-0.5 font-medium">
                    {doc.junior_high_boundaries.map((b, idx) => (
                      <li key={idx}>{b}</li>
                    ))}
                  </ul>
                </div>

                {/* Senior High Guardrails */}
                <div className="bg-amber-50 p-3 rounded-lg border border-amber-200">
                  <span className="font-bold text-amber-800 block mb-1 flex items-center gap-1">
                    <ShieldAlert className="w-3.5 h-3.5 text-amber-600" /> 高中生物負向約束 (Guardrails):
                  </span>
                  <ul className="list-disc list-inside text-amber-900/90 space-y-0.5 font-medium">
                    {doc.senior_high_prohibited_topics.map((p, idx) => (
                      <li key={idx}>{p}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Misconceptions Database Section */}
      <div className="space-y-4 pt-2">
        <h3 className="text-sm font-bold text-slate-500 uppercase tracking-wider flex items-center gap-2">
          <Layers className="w-4 h-4 text-amber-600" />
          迷思概念庫 (Misconception Library)
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredMisconceptions.map((item) => (
            <div
              key={item.id}
              className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm space-y-2.5 hover:border-slate-300 transition"
            >
              <div className="flex items-center justify-between">
                <span className="px-2.5 py-0.5 rounded text-[11px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                  {item.unit}
                </span>
                <span className="text-[10px] text-slate-400 font-mono">{item.id}</span>
              </div>

              <h4 className="text-xs sm:text-sm font-bold text-amber-800 flex items-start gap-1.5">
                <span className="shrink-0 text-amber-600">❌</span>
                <span>迷思概念：{item.concept}</span>
              </h4>

              <p className="text-slate-600 text-xs leading-relaxed">{item.description}</p>

              <div className="pt-2 border-t border-slate-100 text-xs text-emerald-800 font-semibold flex items-start gap-1.5">
                <span className="shrink-0 text-emerald-600">✅</span>
                <span>正確觀念：{item.correct_concept}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

