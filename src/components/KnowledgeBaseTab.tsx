import React, { useState, useEffect } from 'react';
import { CURRICULUM_DOCS, PRESET_MISCONCEPTIONS } from '../data/curriculumData';
import { CurriculumDoc } from '../types';
import { BookOpen, ShieldAlert, CheckCircle2, Search, Layers, Database, Plus, Edit2, Save, X, Trash2 } from 'lucide-react';

export const KnowledgeBaseTab: React.FC = () => {
  // 從 localStorage 載入可編輯的課綱知識庫文件，預設載入 CURRICULUM_DOCS
  const [docs, setDocs] = useState<CurriculumDoc[]>(() => {
    try {
      const saved = localStorage.getItem('custom_curriculum_docs_v1');
      if (saved) {
        return JSON.parse(saved);
      }
    } catch (e) {
      console.error('無法載入本地課綱資料:', e);
    }
    return CURRICULUM_DOCS;
  });

  const [selectedUnit, setSelectedUnit] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // 正在編輯的文件 ID（若為 null 表示目前無編輯）
  const [editingDocId, setEditingDocId] = useState<string | null>(null);
  const [editFormData, setEditFormData] = useState<CurriculumDoc | null>(null);

  // 控制「新增文件」彈視窗狀態
  const [isAddModalOpen, setIsAddModalOpen] = useState<boolean>(false);
  const [newDocData, setNewDocData] = useState<{
    unit: string;
    title: string;
    content: string;
    juniorBoundariesText: string;
    seniorProhibitedText: string;
  }>({
    unit: '光合作用與養分合成',
    title: '',
    content: '',
    juniorBoundariesText: '',
    seniorProhibitedText: '',
  });

  // 自動保存至 localStorage
  useEffect(() => {
    try {
      localStorage.setItem('custom_curriculum_docs_v1', JSON.stringify(docs));
    } catch (e) {
      console.error('無法儲存課綱資料至 localStorage:', e);
    }
  }, [docs]);

  // 過濾文件
  const filteredDocs = docs.filter(
    (d) => selectedUnit === 'all' || d.unit === selectedUnit
  );

  const filteredMisconceptions = PRESET_MISCONCEPTIONS.filter(
    (m) =>
      (selectedUnit === 'all' || m.unit === selectedUnit) &&
      (m.concept.includes(searchQuery) || m.description.includes(searchQuery) || m.unit.includes(searchQuery))
  );

  // 開始編輯文件
  const handleStartEdit = (doc: CurriculumDoc) => {
    setEditingDocId(doc.id);
    setEditFormData({ ...doc });
  };

  // 取消編輯
  const handleCancelEdit = () => {
    setEditingDocId(null);
    setEditFormData(null);
  };

  // 儲存編輯後的文件
  const handleSaveEdit = () => {
    if (!editFormData) return;
    setDocs((prev) => prev.map((d) => (d.id === editFormData.id ? editFormData : d)));
    setEditingDocId(null);
    setEditFormData(null);
  };

  // 刪除文件
  const handleDeleteDoc = (docId: string) => {
    if (window.confirm('確定要刪除此課綱知識庫文件嗎？')) {
      setDocs((prev) => prev.filter((d) => d.id !== docId));
    }
  };

  // 提交新增文件
  const handleCreateDoc = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDocData.title.trim() || !newDocData.content.trim()) {
      alert('請填寫標題與核心內容！');
      return;
    }

    const newDoc: CurriculumDoc = {
      id: `custom_doc_${Date.now()}`,
      unit: newDocData.unit,
      title: newDocData.title.trim(),
      content: newDocData.content.trim(),
      junior_high_boundaries: newDocData.juniorBoundariesText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      senior_high_prohibited_topics: newDocData.seniorProhibitedText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
    };

    setDocs((prev) => [newDoc, ...prev]);
    setIsAddModalOpen(false);
    setNewDocData({
      unit: '光合作用與養分合成',
      title: '',
      content: '',
      juniorBoundariesText: '',
      seniorProhibitedText: '',
    });
  };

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
            包含 108 課綱正向範疇、高中負向約束邊界 (Guardrails) 以及國中生常見迷思概念庫。教師可編輯與新增自訂知識文件。
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* 按鈕：新增課綱知識庫文件 */}
          <button
            id="btn-add-curriculum-doc"
            onClick={() => setIsAddModalOpen(true)}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm transition"
          >
            <Plus className="w-4 h-4" />
            新增課綱知識庫文件
          </button>

          {/* Unit selector */}
          <select
            id="kb-unit-filter"
            value={selectedUnit}
            onChange={(e) => setSelectedUnit(e.target.value)}
            className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:border-indigo-500"
          >
            <option value="all">所有生物單元</option>
            {Array.from(new Set(docs.map((d) => d.unit))).map((unitName) => (
              <option key={unitName} value={unitName}>
                {unitName}
              </option>
            ))}
          </select>

          {/* Search box */}
          <div className="relative w-full sm:w-56">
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
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-500 uppercase tracking-wider flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-indigo-600" />
            課綱知識庫檢索文件 (Vector RAG Documents - 共 {filteredDocs.length} 篇)
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filteredDocs.map((doc) => {
            const isEditing = editingDocId === doc.id;

            if (isEditing && editFormData) {
              return (
                <div
                  key={doc.id}
                  className="bg-indigo-50/50 border-2 border-indigo-400 rounded-xl p-5 shadow-md space-y-4"
                >
                  <div className="flex items-center justify-between border-b border-indigo-200 pb-2">
                    <span className="text-xs font-bold text-indigo-800 flex items-center gap-1">
                      <Edit2 className="w-3.5 h-3.5 text-indigo-600" /> 正在編輯文件
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={handleSaveEdit}
                        className="flex items-center gap-1 px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-xs font-bold shadow-sm"
                      >
                        <Save className="w-3.5 h-3.5" /> 儲存修改
                      </button>
                      <button
                        onClick={handleCancelEdit}
                        className="flex items-center gap-1 px-2.5 py-1 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded text-xs font-bold"
                      >
                        <X className="w-3.5 h-3.5" /> 取消
                      </button>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">單元名稱</label>
                      <input
                        type="text"
                        value={editFormData.unit}
                        onChange={(e) => setEditFormData({ ...editFormData, unit: e.target.value })}
                        className="w-full bg-white border border-slate-300 rounded px-2.5 py-1.5 text-xs font-bold text-slate-800"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">文件標題</label>
                      <input
                        type="text"
                        value={editFormData.title}
                        onChange={(e) => setEditFormData({ ...editFormData, title: e.target.value })}
                        className="w-full bg-white border border-slate-300 rounded px-2.5 py-1.5 text-xs font-bold text-slate-800"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">核心內容描述</label>
                      <textarea
                        rows={4}
                        value={editFormData.content}
                        onChange={(e) => setEditFormData({ ...editFormData, content: e.target.value })}
                        className="w-full bg-white border border-slate-300 rounded px-2.5 py-1.5 text-xs font-medium text-slate-800 leading-relaxed"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-indigo-800 mb-1">國中課綱重點 (每行一項)</label>
                      <textarea
                        rows={3}
                        value={editFormData.junior_high_boundaries.join('\n')}
                        onChange={(e) =>
                          setEditFormData({
                            ...editFormData,
                            junior_high_boundaries: e.target.value.split('\n'),
                          })
                        }
                        className="w-full bg-white border border-indigo-200 rounded px-2.5 py-1.5 text-xs text-slate-800"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-amber-800 mb-1">高中負向約束禁區 (每行一項)</label>
                      <textarea
                        rows={3}
                        value={editFormData.senior_high_prohibited_topics.join('\n')}
                        onChange={(e) =>
                          setEditFormData({
                            ...editFormData,
                            senior_high_prohibited_topics: e.target.value.split('\n'),
                          })
                        }
                        className="w-full bg-white border border-amber-200 rounded px-2.5 py-1.5 text-xs text-slate-800"
                      />
                    </div>
                  </div>
                </div>
              );
            }

            return (
              <div
                key={doc.id}
                className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-4 flex flex-col justify-between hover:border-slate-300 transition"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="px-2.5 py-1 rounded bg-indigo-50 border border-indigo-200 text-indigo-700 text-xs font-bold">
                      {doc.unit}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleStartEdit(doc)}
                        className="flex items-center gap-1 px-2.5 py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold border border-slate-200 transition"
                        title="編輯此文檔"
                      >
                        <Edit2 className="w-3 h-3 text-slate-600" />
                        編輯
                      </button>
                      <button
                        onClick={() => handleDeleteDoc(doc.id)}
                        className="p-1 rounded hover:bg-red-50 text-slate-400 hover:text-red-600 transition"
                        title="刪除文檔"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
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
            );
          })}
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

      {/* Modal: 新增課綱知識庫文件 */}
      {isAddModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 space-y-5 shadow-xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                <Plus className="w-5 h-5 text-indigo-600" />
                新增課綱知識庫檢索文件
              </h3>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateDoc} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">所屬生物單元</label>
                <input
                  type="text"
                  required
                  placeholder="例如：光合作用與養分合成"
                  value={newDocData.unit}
                  onChange={(e) => setNewDocData({ ...newDocData, unit: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-medium text-slate-800 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">文件標題</label>
                <input
                  type="text"
                  required
                  placeholder="例如：108課綱國中生物 - 臺灣特有種植物光合作用"
                  value={newDocData.title}
                  onChange={(e) => setNewDocData({ ...newDocData, title: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-medium text-slate-800 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">核心內容 (RAG Vector Content)</label>
                <textarea
                  rows={4}
                  required
                  placeholder="請輸入詳細的國中生物核心概念說明..."
                  value={newDocData.content}
                  onChange={(e) => setNewDocData({ ...newDocData, content: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-medium text-slate-800 leading-relaxed focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-indigo-800 mb-1">
                  國中課綱重點範疇 (每行一項)
                </label>
                <textarea
                  rows={3}
                  placeholder="例如：&#10;光反應與碳反應產物&#10;發生的主要場所為葉綠體"
                  value={newDocData.juniorBoundariesText}
                  onChange={(e) => setNewDocData({ ...newDocData, juniorBoundariesText: e.target.value })}
                  className="w-full bg-slate-50 border border-indigo-200 rounded-lg px-3 py-2 text-xs font-medium text-slate-800 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-amber-800 mb-1">
                  高中生物負向約束禁區 (每行一項)
                </label>
                <textarea
                  rows={3}
                  placeholder="例如：&#10;嚴禁出現卡爾文循環 RuBP 轉換細節&#10;嚴禁出現光系統 I 與 II 電子傳遞鏈"
                  value={newDocData.seniorProhibitedText}
                  onChange={(e) => setNewDocData({ ...newDocData, seniorProhibitedText: e.target.value })}
                  className="w-full bg-slate-50 border border-amber-200 rounded-lg px-3 py-2 text-xs font-medium text-slate-800 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 rounded-lg text-xs font-bold text-slate-600 bg-slate-100 hover:bg-slate-200"
                >
                  取消
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 shadow-sm"
                >
                  確定新增文件
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
