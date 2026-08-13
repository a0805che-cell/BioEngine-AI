import React, { useState, useEffect } from 'react';
import { CURRICULUM_DOCS, PRESET_MISCONCEPTIONS } from '../data/curriculumData';
import { CurriculumDoc, MisconceptionItem } from '../types';
import {
  BookOpen,
  ShieldAlert,
  CheckCircle2,
  Search,
  Layers,
  Database,
  Plus,
  Edit3,
  Trash2,
  RotateCcw,
  Save,
  X,
  FileText,
  AlertCircle,
} from 'lucide-react';

const DOCS_STORAGE_KEY = 'bio_rag_curriculum_docs_v2';
const MISC_STORAGE_KEY = 'bio_rag_misconceptions_v2';

export const KnowledgeBaseTab: React.FC = () => {
  // Curriculum Documents State
  const [docs, setDocs] = useState<CurriculumDoc[]>(() => {
    try {
      const saved = localStorage.getItem(DOCS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          // Merge missing default CURRICULUM_DOCS into saved array
          const existingIds = new Set(parsed.map((d: CurriculumDoc) => d.id));
          const missingDefaults = CURRICULUM_DOCS.filter((d) => !existingIds.has(d.id));
          return [...parsed, ...missingDefaults];
        }
      }
    } catch (e) {
      console.error('Failed to parse saved curriculum docs:', e);
    }
    return CURRICULUM_DOCS;
  });

  // Misconceptions State
  const [misconceptions, setMisconceptions] = useState<MisconceptionItem[]>(() => {
    try {
      const saved = localStorage.getItem(MISC_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          // Merge missing default PRESET_MISCONCEPTIONS into saved array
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

  const [selectedUnit, setSelectedUnit] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Save to LocalStorage on changes
  useEffect(() => {
    try {
      localStorage.setItem(DOCS_STORAGE_KEY, JSON.stringify(docs));
    } catch (e) {
      console.error('Failed to save docs to localStorage:', e);
    }
  }, [docs]);

  useEffect(() => {
    try {
      localStorage.setItem(MISC_STORAGE_KEY, JSON.stringify(misconceptions));
    } catch (e) {
      console.error('Failed to save misconceptions to localStorage:', e);
    }
  }, [misconceptions]);

  // Modal / Editing State for Curriculum Docs
  const [isDocModalOpen, setIsDocModalOpen] = useState<boolean>(false);
  const [editingDocId, setEditingDocId] = useState<string | null>(null);

  // Form State for Doc Modal
  const [docUnit, setDocUnit] = useState<string>('');
  const [customUnit, setCustomUnit] = useState<string>('');
  const [docTitle, setDocTitle] = useState<string>('');
  const [docContent, setDocContent] = useState<string>('');
  const [docJuniorBoundaries, setDocJuniorBoundaries] = useState<string>('');
  const [docSeniorProhibited, setDocSeniorProhibited] = useState<string>('');

  // Modal / Editing State for Misconceptions
  const [isMiscModalOpen, setIsMiscModalOpen] = useState<boolean>(false);
  const [editingMiscId, setEditingMiscId] = useState<string | null>(null);
  const [miscUnit, setMiscUnit] = useState<string>('');
  const [customMiscUnit, setCustomMiscUnit] = useState<string>('');
  const [miscConcept, setMiscConcept] = useState<string>('');
  const [miscDescription, setMiscDescription] = useState<string>('');
  const [miscCorrectConcept, setMiscCorrectConcept] = useState<string>('');

  // Unique Units List for dropdowns
  const availableUnits = Array.from(
    new Set([
      '生物的基本單位與細胞構造',
      '物質進出細胞的方式與生物體的組成層次',
      '光合作用與養分合成',
      '呼吸作用與能量釋放',
      '消化系統與養分吸收',
      '植物物質運輸作用',
      '遺傳學與孟德爾法則',
      ...docs.map((d) => d.unit),
      ...misconceptions.map((m) => m.unit),
    ])
  ).filter(Boolean);

  // Filtered lists
  const filteredDocs = docs.filter(
    (d) =>
      (selectedUnit === 'all' || d.unit === selectedUnit) &&
      (searchQuery === '' ||
        d.title.includes(searchQuery) ||
        d.content.includes(searchQuery) ||
        d.unit.includes(searchQuery))
  );

  const filteredMisconceptions = misconceptions.filter(
    (m) =>
      (selectedUnit === 'all' || m.unit === selectedUnit) &&
      (searchQuery === '' ||
        m.concept.includes(searchQuery) ||
        m.description.includes(searchQuery) ||
        m.unit.includes(searchQuery))
  );

  // Reset to default preset
  const handleResetDocsToDefault = () => {
    if (window.confirm('確定要將【課綱檢索文件】還原至預設 108 課綱內容嗎？您新增或修改的文件將會重置。')) {
      setDocs(CURRICULUM_DOCS);
      localStorage.removeItem(DOCS_STORAGE_KEY);
    }
  };

  const handleResetMisconceptionsToDefault = () => {
    if (window.confirm('確定要將【迷思概念庫】還原至預設集嗎？')) {
      setMisconceptions(PRESET_MISCONCEPTIONS);
      localStorage.removeItem(MISC_STORAGE_KEY);
    }
  };

  // Open Add/Edit Modal for Doc
  const handleOpenDocModal = (docToEdit?: CurriculumDoc, defaultUnit?: string) => {
    if (docToEdit) {
      setEditingDocId(docToEdit.id);
      setDocUnit(docToEdit.unit);
      setCustomUnit('');
      setDocTitle(docToEdit.title);
      setDocContent(docToEdit.content);
      setDocJuniorBoundaries(docToEdit.junior_high_boundaries.join('\n'));
      setDocSeniorProhibited(docToEdit.senior_high_prohibited_topics.join('\n'));
    } else {
      setEditingDocId(null);
      setDocUnit(defaultUnit || availableUnits[0] || '光合作用與養分合成');
      setCustomUnit('');
      setDocTitle('');
      setDocContent('');
      setDocJuniorBoundaries('');
      setDocSeniorProhibited('');
    }
    setIsDocModalOpen(true);
  };

  // Save Doc Handler
  const handleSaveDoc = (e: React.FormEvent) => {
    e.preventDefault();
    const finalUnit = docUnit === '__new__' ? customUnit.trim() : docUnit;

    if (!finalUnit) {
      alert('請選擇或輸入單元名稱！');
      return;
    }
    if (!docTitle.trim()) {
      alert('請輸入文件標題！');
      return;
    }
    if (!docContent.trim()) {
      alert('請輸入核心檢索內容！');
      return;
    }

    const juniorList = docJuniorBoundaries
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);

    const seniorList = docSeniorProhibited
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);

    if (editingDocId) {
      // Update existing
      setDocs((prev) =>
        prev.map((d) =>
          d.id === editingDocId
            ? {
                ...d,
                unit: finalUnit,
                title: docTitle.trim(),
                content: docContent.trim(),
                junior_high_boundaries: juniorList,
                senior_high_prohibited_topics: seniorList,
              }
            : d
        )
      );
    } else {
      // Add new
      const newDoc: CurriculumDoc = {
        id: `custom_doc_${Date.now()}`,
        unit: finalUnit,
        title: docTitle.trim(),
        content: docContent.trim(),
        junior_high_boundaries: juniorList,
        senior_high_prohibited_topics: seniorList,
      };
      setDocs((prev) => [newDoc, ...prev]);
    }

    setIsDocModalOpen(false);
  };

  // Delete Doc
  const handleDeleteDoc = (id: string, title: string) => {
    if (window.confirm(`確定要刪除「${title}」此筆課綱檢索文件嗎？`)) {
      setDocs((prev) => prev.filter((d) => d.id !== id));
    }
  };

  // Open Add/Edit Modal for Misconception
  const handleOpenMiscModal = (miscToEdit?: MisconceptionItem, defaultUnit?: string) => {
    if (miscToEdit) {
      setEditingMiscId(miscToEdit.id);
      setMiscUnit(miscToEdit.unit);
      setCustomMiscUnit('');
      setMiscConcept(miscToEdit.concept);
      setMiscDescription(miscToEdit.description);
      setMiscCorrectConcept(miscToEdit.correct_concept);
    } else {
      setEditingMiscId(null);
      setMiscUnit(defaultUnit || availableUnits[0] || '光合作用與養分合成');
      setCustomMiscUnit('');
      setMiscConcept('');
      setMiscDescription('');
      setMiscCorrectConcept('');
    }
    setIsMiscModalOpen(true);
  };

  // Save Misconception Handler
  const handleSaveMisc = (e: React.FormEvent) => {
    e.preventDefault();
    const finalUnit = miscUnit === '__new__' ? customMiscUnit.trim() : miscUnit;

    if (!finalUnit) {
      alert('請選擇或輸入單元名稱！');
      return;
    }
    if (!miscConcept.trim()) {
      alert('請輸入迷思概念名稱！');
      return;
    }

    if (editingMiscId) {
      setMisconceptions((prev) =>
        prev.map((m) =>
          m.id === editingMiscId
            ? {
                ...m,
                unit: finalUnit,
                concept: miscConcept.trim(),
                description: miscDescription.trim(),
                correct_concept: miscCorrectConcept.trim(),
              }
            : m
        )
      );
    } else {
      const newMisc: MisconceptionItem = {
        id: `custom_misc_${Date.now()}`,
        unit: finalUnit,
        concept: miscConcept.trim(),
        description: miscDescription.trim(),
        correct_concept: miscCorrectConcept.trim(),
      };
      setMisconceptions((prev) => [newMisc, ...prev]);
    }

    setIsMiscModalOpen(false);
  };

  // Delete Misconception
  const handleDeleteMisc = (id: string, concept: string) => {
    if (window.confirm(`確定要刪除「${concept}」此迷思概念條目嗎？`)) {
      setMisconceptions((prev) => prev.filter((m) => m.id !== id));
    }
  };

  // Units list to display
  const unitsToDisplay = availableUnits.filter((unitName) => {
    if (selectedUnit !== 'all' && unitName !== selectedUnit) {
      return false;
    }
    if (searchQuery.trim() !== '') {
      const q = searchQuery.trim().toLowerCase();
      const hasMatchingDoc = docs.some(
        (d) =>
          d.unit === unitName &&
          (d.title.toLowerCase().includes(q) ||
            d.content.toLowerCase().includes(q) ||
            d.unit.toLowerCase().includes(q) ||
            d.junior_high_boundaries.some((b) => b.toLowerCase().includes(q)) ||
            d.senior_high_prohibited_topics.some((p) => p.toLowerCase().includes(q)))
      );
      const hasMatchingMisc = misconceptions.some(
        (m) =>
          m.unit === unitName &&
          (m.concept.toLowerCase().includes(q) ||
            m.description.toLowerCase().includes(q) ||
            m.correct_concept.toLowerCase().includes(q) ||
            m.unit.toLowerCase().includes(q))
      );
      return hasMatchingDoc || hasMatchingMisc;
    }
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Top Banner with Search and Unit Filters */}
      <div className="bg-white border border-slate-200 p-5 rounded-2xl shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg sm:text-xl font-bold text-slate-800 flex items-center gap-2">
            <Database className="w-5 h-5 text-indigo-600 shrink-0" />
            108 國中生物知識庫與迷思概念資料庫 (RAG Store)
          </h2>
          <p className="text-slate-500 text-xs sm:text-sm mt-1">
            包含 108 課綱正向範疇、高中負向約束邊界 (Guardrails) 以及國中生常見迷思概念庫。各單元皆採【卷軸化視窗】設計以簡化版面。
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-center gap-3 shrink-0">
          {/* Unit selector */}
          <select
            id="kb-unit-filter"
            value={selectedUnit}
            onChange={(e) => setSelectedUnit(e.target.value)}
            className="w-full sm:w-auto bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="all">所有生物單元 (共 {availableUnits.length} 單元)</option>
            {availableUnits.map((unitName) => (
              <option key={unitName} value={unitName}>
                {unitName}
              </option>
            ))}
          </select>

          {/* Search box */}
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="搜尋關鍵字或迷思..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-slate-50 border border-slate-300 rounded-xl pl-9 pr-3 py-2 text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>
      </div>

      {/* RAG Store Summary Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-indigo-50/60 p-3.5 rounded-xl border border-indigo-100">
        <div className="flex items-center gap-2 text-xs font-bold text-indigo-900">
          <Layers className="w-4 h-4 text-indigo-600" />
          <span>檢視統計：目前呈現 {unitsToDisplay.length} 個單元</span>
          <span className="text-slate-400">|</span>
          <span className="text-indigo-700">課綱檢索文件：{filteredDocs.length} 篇</span>
          <span className="text-slate-400">|</span>
          <span className="text-amber-800">迷思概念：{filteredMisconceptions.length} 條</span>
        </div>

        <div className="flex items-center gap-2">
          <button
            id="btn-add-curriculum-doc"
            onClick={() => handleOpenDocModal()}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 active:scale-[0.98] text-white rounded-lg text-xs font-bold transition shadow-sm"
          >
            <Plus className="w-4 h-4" />
            <span>新增檢索文件</span>
          </button>

          <button
            id="btn-add-misconception"
            onClick={() => handleOpenMiscModal()}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-600 hover:bg-amber-700 active:scale-[0.98] text-white rounded-lg text-xs font-bold transition shadow-sm"
          >
            <Plus className="w-4 h-4" />
            <span>新增迷思條目</span>
          </button>

          <button
            onClick={() => {
              handleResetDocsToDefault();
              handleResetMisconceptionsToDefault();
            }}
            title="重置知識庫與迷思庫至預設集"
            className="p-1.5 text-slate-500 hover:text-slate-800 hover:bg-white rounded-lg transition border border-transparent hover:border-slate-200"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Unit-by-Unit Scrollable Sections */}
      {unitsToDisplay.length === 0 ? (
        <div className="bg-white border border-dashed border-slate-300 rounded-2xl p-12 text-center text-slate-500 text-xs sm:text-sm">
          沒有符合搜尋或篩選條件的生物單元與內容。您可以調整關鍵字或重設篩選條件。
        </div>
      ) : (
        <div className="space-y-6">
          {unitsToDisplay.map((unitName) => {
            const unitDocs = filteredDocs.filter((d) => d.unit === unitName);
            const unitMisconceptions = filteredMisconceptions.filter((m) => m.unit === unitName);

            return (
              <div
                key={unitName}
                className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden transition hover:border-slate-300"
              >
                {/* Unit Header Bar */}
                <div className="bg-slate-50/90 border-b border-slate-200 px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="p-1.5 bg-indigo-100 text-indigo-700 rounded-lg shrink-0">
                      <BookOpen className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                        {unitName}
                      </h3>
                      <p className="text-[11px] text-slate-500 font-medium">
                        收錄 108 課綱正負向約束範疇與迷思概念診斷
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className="px-2.5 py-1 bg-indigo-50 border border-indigo-200 text-indigo-700 text-xs font-bold rounded-lg flex items-center gap-1">
                      <FileText className="w-3.5 h-3.5" /> {unitDocs.length} 篇文件
                    </span>
                    <span className="px-2.5 py-1 bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold rounded-lg flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5" /> {unitMisconceptions.length} 條迷思
                    </span>
                    <button
                      onClick={() => handleOpenDocModal(undefined, unitName)}
                      className="px-2.5 py-1 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold transition flex items-center gap-1 active:scale-[0.98]"
                    >
                      <Plus className="w-3.5 h-3.5" /> 新增文件
                    </button>
                    <button
                      onClick={() => handleOpenMiscModal(undefined, unitName)}
                      className="px-2.5 py-1 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-xs font-bold transition flex items-center gap-1 active:scale-[0.98]"
                    >
                      <Plus className="w-3.5 h-3.5" /> 新增迷思
                    </button>
                  </div>
                </div>

                {/* Unit Content Grid: 2 Scrollable Viewport Columns */}
                <div className="p-4 grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {/* Left Viewport Column: Vector RAG Docs */}
                  <div className="space-y-2 flex flex-col">
                    <div className="flex items-center justify-between px-1">
                      <span className="text-xs font-bold text-indigo-900 flex items-center gap-1.5">
                        <BookOpen className="w-3.5 h-3.5 text-indigo-600" />
                        課綱知識庫檢索文件 (Vector RAG Docs)
                      </span>
                      <span className="text-[10px] text-slate-400 font-mono">上下捲軸視窗</span>
                    </div>

                    {/* Scrollable Viewport Container */}
                    <div className="max-h-[380px] overflow-y-auto custom-scrollbar p-2.5 bg-indigo-50/30 rounded-xl border border-indigo-100/80 space-y-3">
                      {unitDocs.length === 0 ? (
                        <div className="p-8 text-center text-slate-400 text-xs italic bg-white rounded-xl border border-dashed border-slate-200">
                          此單元尚無課綱檢索文件
                        </div>
                      ) : (
                        unitDocs.map((doc) => (
                          <div
                            key={doc.id}
                            className="bg-white border border-slate-200 rounded-xl p-3.5 shadow-2xs space-y-2.5 hover:border-indigo-200 transition"
                          >
                            <div className="flex items-center justify-between">
                              <h4 className="text-xs sm:text-sm font-bold text-slate-800">{doc.title}</h4>
                              <div className="flex items-center gap-1">
                                <span className="text-[10px] text-slate-400 font-mono mr-1">ID: {doc.id}</span>
                                <button
                                  onClick={() => handleOpenDocModal(doc)}
                                  className="p-1 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded transition"
                                  title="編輯文件"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={() => handleDeleteDoc(doc.id, doc.title)}
                                  className="p-1 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded transition"
                                  title="刪除文件"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>

                            {/* Inner Scroll Box for Core Content */}
                            <div className="max-h-32 overflow-y-auto custom-scrollbar text-slate-700 text-xs leading-relaxed bg-slate-50 p-2.5 rounded-lg border border-slate-200 font-sans whitespace-pre-line">
                              「{doc.content}」
                            </div>

                            {/* Inner Scroll Boxes for Scopes */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                              {/* Junior High */}
                              <div className="bg-indigo-50/80 p-2 rounded-lg border border-indigo-100 max-h-28 overflow-y-auto custom-scrollbar">
                                <span className="font-bold text-indigo-900 block mb-1 flex items-center gap-1">
                                  <CheckCircle2 className="w-3 h-3 text-indigo-600 shrink-0" /> 國中課綱正向範疇:
                                </span>
                                {doc.junior_high_boundaries.length > 0 ? (
                                  <ul className="list-disc list-inside text-indigo-950 space-y-0.5 font-medium">
                                    {doc.junior_high_boundaries.map((b, idx) => (
                                      <li key={idx}>{b}</li>
                                    ))}
                                  </ul>
                                ) : (
                                  <span className="text-slate-400 italic">無設定正向範疇</span>
                                )}
                              </div>

                              {/* Senior High Guardrails */}
                              <div className="bg-amber-50/80 p-2 rounded-lg border border-amber-200 max-h-28 overflow-y-auto custom-scrollbar-amber">
                                <span className="font-bold text-amber-900 block mb-1 flex items-center gap-1">
                                  <ShieldAlert className="w-3 h-3 text-amber-600 shrink-0" /> 高中負向約束 (Guardrails):
                                </span>
                                {doc.senior_high_prohibited_topics.length > 0 ? (
                                  <ul className="list-disc list-inside text-amber-950 space-y-0.5 font-medium">
                                    {doc.senior_high_prohibited_topics.map((p, idx) => (
                                      <li key={idx}>{p}</li>
                                    ))}
                                  </ul>
                                ) : (
                                  <span className="text-slate-400 italic">無設定負向約束</span>
                                )}
                              </div>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                  {/* Right Viewport Column: Misconceptions */}
                  <div className="space-y-2 flex flex-col">
                    <div className="flex items-center justify-between px-1">
                      <span className="text-xs font-bold text-amber-900 flex items-center gap-1.5">
                        <Layers className="w-3.5 h-3.5 text-amber-600" />
                        迷思概念與診斷對照 (Misconceptions)
                      </span>
                      <span className="text-[10px] text-slate-400 font-mono">上下捲軸視窗</span>
                    </div>

                    {/* Scrollable Viewport Container */}
                    <div className="max-h-[380px] overflow-y-auto custom-scrollbar-amber p-2.5 bg-amber-50/30 rounded-xl border border-amber-100/80 space-y-2.5">
                      {unitMisconceptions.length === 0 ? (
                        <div className="p-8 text-center text-slate-400 text-xs italic bg-white rounded-xl border border-dashed border-slate-200">
                          此單元尚無迷思概念條目
                        </div>
                      ) : (
                        unitMisconceptions.map((item) => (
                          <div
                            key={item.id}
                            className="bg-white border border-slate-200 rounded-xl p-3 shadow-2xs space-y-2 hover:border-amber-300 transition"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <h4 className="text-xs sm:text-sm font-bold text-amber-900 flex items-start gap-1.5">
                                <span className="shrink-0 text-amber-600 mt-0.5">❌</span>
                                <span>{item.concept}</span>
                              </h4>
                              <div className="flex items-center gap-0.5 shrink-0">
                                <button
                                  onClick={() => handleOpenMiscModal(item)}
                                  className="p-1 text-slate-400 hover:text-amber-700 hover:bg-amber-50 rounded transition"
                                  title="編輯迷思"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={() => handleDeleteMisc(item.id, item.concept)}
                                  className="p-1 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded transition"
                                  title="刪除"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>

                            {item.description && (
                              <p className="text-slate-600 text-xs leading-relaxed bg-slate-50/80 p-2 rounded-lg border border-slate-100">
                                {item.description}
                              </p>
                            )}

                            {item.correct_concept && (
                              <div className="text-xs text-emerald-800 font-semibold bg-emerald-50/80 p-2 rounded-lg border border-emerald-100 flex items-start gap-1.5">
                                <span className="shrink-0 text-emerald-600 mt-0.5">✅</span>
                                <span>{item.correct_concept}</span>
                              </div>
                            )}
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}


      {/* Modal: Add/Edit Curriculum Doc */}
      {isDocModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl space-y-5 border border-slate-200 my-8">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg">
                  <FileText className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold text-slate-800">
                  {editingDocId ? '編輯課綱檢索文件' : '新增課綱檢索文件'}
                </h3>
              </div>
              <button
                onClick={() => setIsDocModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveDoc} className="space-y-4 text-xs sm:text-sm">
              {/* Unit Selection */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block font-bold text-slate-700">所屬生物單元</label>
                  <select
                    value={docUnit}
                    onChange={(e) => setDocUnit(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    {availableUnits.map((u) => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                    <option value="__new__">+ 新增自訂單元...</option>
                  </select>
                </div>

                {docUnit === '__new__' && (
                  <div className="space-y-1">
                    <label className="block font-bold text-slate-700">新單元名稱</label>
                    <input
                      type="text"
                      placeholder="例如：細胞構造與顯微鏡"
                      value={customUnit}
                      onChange={(e) => setCustomUnit(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      required
                    />
                  </div>
                )}

                <div className="space-y-1 sm:col-span-2">
                  <label className="block font-bold text-slate-700">文件標題</label>
                  <input
                    type="text"
                    placeholder="例如：108課綱國中生物 - 細胞呼吸作用"
                    value={docTitle}
                    onChange={(e) => setDocTitle(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-xs sm:text-sm font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    required
                  />
                </div>
              </div>

              {/* Document Content */}
              <div className="space-y-1">
                <label className="block font-bold text-slate-700 flex items-center justify-between">
                  <span>核心檢索內容 (RAG Text Content)</span>
                  <span className="text-[11px] font-normal text-slate-400">供 AI 出題時作為參考依據</span>
                </label>
                <textarea
                  rows={5}
                  placeholder="請輸入此單元的核心概念、反應式或重點提示..."
                  value={docContent}
                  onChange={(e) => setDocContent(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl p-3 text-xs sm:text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 leading-relaxed font-sans"
                  required
                />
              </div>

              {/* Boundaries & Guardrails */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block font-bold text-indigo-800 flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5 text-indigo-600" />
                    國中課綱正向範疇 (每行一條)
                  </label>
                  <textarea
                    rows={4}
                    placeholder="例如：&#10;光反應與碳反應的原料與產物&#10;發生的主要場所為葉綠體"
                    value={docJuniorBoundaries}
                    onChange={(e) => setDocJuniorBoundaries(e.target.value)}
                    className="w-full bg-indigo-50/50 border border-indigo-200 rounded-xl p-2.5 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div className="space-y-1">
                  <label className="block font-bold text-amber-800 flex items-center gap-1">
                    <ShieldAlert className="w-3.5 h-3.5 text-amber-600" />
                    高中負向約束 Guardrails (每行一條)
                  </label>
                  <textarea
                    rows={4}
                    placeholder="例如：&#10;卡爾文循環 (Calvin cycle) 化學步驟&#10;電子傳遞鏈 (ETC) 細節"
                    value={docSeniorProhibited}
                    onChange={(e) => setDocSeniorProhibited(e.target.value)}
                    className="w-full bg-amber-50/50 border border-amber-200 rounded-xl p-2.5 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              {/* Action buttons */}
              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsDocModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold transition text-xs"
                >
                  取消
                </button>
                <button
                  type="submit"
                  className="flex items-center gap-1.5 px-5 py-2 bg-indigo-600 hover:bg-indigo-700 active:scale-[0.98] text-white rounded-xl font-bold transition shadow text-xs"
                >
                  <Save className="w-4 h-4" />
                  <span>儲存課綱檢索文件</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Add/Edit Misconception */}
      {isMiscModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4 border border-slate-200 my-8">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-amber-50 text-amber-600 rounded-lg">
                  <AlertCircle className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold text-slate-800">
                  {editingMiscId ? '編輯迷思概念' : '新增迷思概念'}
                </h3>
              </div>
              <button
                onClick={() => setIsMiscModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveMisc} className="space-y-4 text-xs sm:text-sm">
              <div className="space-y-1">
                <label className="block font-bold text-slate-700">所屬生物單元</label>
                <select
                  value={miscUnit}
                  onChange={(e) => setMiscUnit(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500"
                >
                  {availableUnits.map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                  <option value="__new__">+ 新增自訂單元...</option>
                </select>
              </div>

              {miscUnit === '__new__' && (
                <div className="space-y-1">
                  <label className="block font-bold text-slate-700">新單元名稱</label>
                  <input
                    type="text"
                    placeholder="例如：神經系統與感官"
                    value={customMiscUnit}
                    onChange={(e) => setCustomMiscUnit(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500"
                    required
                  />
                </div>
              )}

              <div className="space-y-1">
                <label className="block font-bold text-amber-800">迷思概念簡述 (Concept)</label>
                <input
                  type="text"
                  placeholder="例如：植物夜間只進行呼吸作用，白天只進行光合作用..."
                  value={miscConcept}
                  onChange={(e) => setMiscConcept(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="block font-bold text-slate-700">學生常見思考迷思說明 (Description)</label>
                <textarea
                  rows={2}
                  placeholder="說明學生為什麼容易誤解或混淆這個觀念..."
                  value={miscDescription}
                  onChange={(e) => setMiscDescription(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl p-2.5 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>

              <div className="space-y-1">
                <label className="block font-bold text-emerald-800">正確科學觀念導正 (Correct Concept)</label>
                <textarea
                  rows={2}
                  placeholder="寫下正確的國中生物觀念以供導正教學..."
                  value={miscCorrectConcept}
                  onChange={(e) => setMiscCorrectConcept(e.target.value)}
                  className="w-full bg-emerald-50/50 border border-emerald-200 rounded-xl p-2.5 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsMiscModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold transition text-xs"
                >
                  取消
                </button>
                <button
                  type="submit"
                  className="flex items-center gap-1.5 px-5 py-2 bg-amber-600 hover:bg-amber-700 active:scale-[0.98] text-white rounded-xl font-bold transition shadow text-xs"
                >
                  <Save className="w-4 h-4" />
                  <span>儲存迷思概念</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
