import React, { useState, useMemo } from 'react';
import { QuizDiagnosticRecord } from '../types';
import { CURRICULUM_DOCS, PRESET_MISCONCEPTIONS } from '../data/curriculumData';
import {
  Table,
  Search,
  Filter,
  FileSpreadsheet,
  Trash2,
  TrendingUp,
  AlertTriangle,
  CheckCircle2,
  GraduationCap,
  Calendar,
  XCircle,
  PieChart,
  X,
  Award,
  BarChart2,
  Check,
  Play,
} from 'lucide-react';

interface DiagnosticResultsTabProps {
  logs: QuizDiagnosticRecord[];
  onClearLogs?: () => void;
}

// 預設模擬測驗紀錄（若歷程表尚無資料時，供教師即時體驗分析）
const SEED_LOGS: QuizDiagnosticRecord[] = [
  { id: 'seed-1', date: '2026-07-27', unit: '光合作用與養分合成', className: '701', seatNo: '01', score: 0, misconception: '植物夜間只進行呼吸作用，白天只進行光合作用不進行呼吸作用', isCorrect: false },
  { id: 'seed-2', date: '2026-07-27', unit: '光合作用與養分合成', className: '701', seatNo: '05', score: 0, misconception: '植物夜間只進行呼吸作用，白天只進行光合作用不進行呼吸作用', isCorrect: false },
  { id: 'seed-3', date: '2026-07-26', unit: '光合作用與養分合成', className: '701', seatNo: '12', score: 0, misconception: '光合作用的主要目的是幫助人類與動物製造氧氣', isCorrect: false },
  { id: 'seed-4', date: '2026-07-25', unit: '光合作用與養分合成', className: '701', seatNo: '18', score: 0, misconception: '光合作用的主要目的是幫助人類與動物製造氧氣', isCorrect: false },
  { id: 'seed-5', date: '2026-07-24', unit: '光合作用與養分合成', className: '701', seatNo: '22', score: 0, misconception: '光反應在白天發生，暗反應（碳反應）只在夜間發生', isCorrect: false },
  { id: 'seed-6', date: '2026-07-23', unit: '呼吸作用與能量釋放', className: '701', seatNo: '03', score: 0, misconception: '呼吸作用就是指肺部的吸氣與呼氣氣體交換（吐納）', isCorrect: false },
  { id: 'seed-7', date: '2026-07-22', unit: '消化系統與養分吸收', className: '701', seatNo: '08', score: 0, misconception: '膽汁含有膽汁酶，可以化學性分解油脂', isCorrect: false },
  { id: 'seed-8', date: '2026-07-21', unit: '植物物質運輸作用', className: '701', seatNo: '15', score: 0, misconception: '木質部與韌皮部皆可雙向運輸水分與養分', isCorrect: false },
  { id: 'seed-9', date: '2026-07-27', unit: '遺傳學與孟德爾法則', className: '702', seatNo: '02', score: 0, misconception: '顯性基因出現的機率一定比較高，族群中表現型一定是顯性佔大多數', isCorrect: false },
  { id: 'seed-10', date: '2026-07-26', unit: '遺傳學與孟德爾法則', className: '702', seatNo: '10', score: 0, misconception: '後天獲得的特徵（如鍛鍊肌肉或曬黑）可以遺傳給下一代', isCorrect: false },
  { id: 'seed-11', date: '2026-07-27', unit: '光合作用與養分合成', className: '701', seatNo: '09', score: 100, misconception: '無迷思（觀念正確）', isCorrect: true },
  { id: 'seed-12', date: '2026-07-26', unit: '消化系統與養分吸收', className: '701', seatNo: '14', score: 100, misconception: '無迷思（觀念正確）', isCorrect: true },
];

export const DiagnosticResultsTab: React.FC<DiagnosticResultsTabProps> = ({
  logs,
  onClearLogs,
}) => {
  // 若正式紀錄為空，則載入種子示範紀錄
  const activeLogs = logs.length > 0 ? logs : SEED_LOGS;

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedClassFilter, setSelectedClassFilter] = useState('ALL');
  const [selectedUnitFilter, setSelectedUnitFilter] = useState('ALL');

  // 控制「迷失概念分析」彈視窗與草稿/生效狀態
  const [isAnalyticsModalOpen, setIsAnalyticsModalOpen] = useState(false);

  // 1. 草稿篩選狀態（使用者切換選單時暫存，尚未按確定）
  const [draftClass, setDraftClass] = useState('ALL');
  const [draftTimeRange, setDraftTimeRange] = useState<'ALL' | '7DAYS' | '30DAYS' | '90DAYS' | 'CUSTOM'>('ALL');
  const [draftStartDate, setDraftStartDate] = useState('');
  const [draftEndDate, setDraftEndDate] = useState('');

  // 2. 已確認生效的分析條件（按下「確定進行分析」按鈕後才更新）
  const [appliedClass, setAppliedClass] = useState('ALL');
  const [appliedTimeRange, setAppliedTimeRange] = useState<'ALL' | '7DAYS' | '30DAYS' | '90DAYS' | 'CUSTOM'>('ALL');
  const [appliedStartDate, setAppliedStartDate] = useState('');
  const [appliedEndDate, setAppliedEndDate] = useState('');

  const classesList = ['701', '702', '703', '704', '705', '706', '707', '708', '709'];

  // 按下「確定進行分析」按鈕觸發
  const handleConfirmAnalysis = () => {
    setAppliedClass(draftClass);
    setAppliedTimeRange(draftTimeRange);
    setAppliedStartDate(draftStartDate);
    setAppliedEndDate(draftEndDate);
  };

  // 打開 Modal 時同步草稿與已套用條件
  const handleOpenModal = () => {
    setDraftClass(appliedClass);
    setDraftTimeRange(appliedTimeRange);
    setDraftStartDate(appliedStartDate);
    setDraftEndDate(appliedEndDate);
    setIsAnalyticsModalOpen(true);
  };

  // 列表過濾
  const filteredLogs = activeLogs.filter((log) => {
    const matchesSearch =
      log.className.includes(searchTerm) ||
      log.seatNo.includes(searchTerm) ||
      log.unit.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.misconception.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesClass = selectedClassFilter === 'ALL' || log.className === selectedClassFilter;
    const matchesUnit = selectedUnitFilter === 'ALL' || log.unit === selectedUnitFilter;

    return matchesSearch && matchesClass && matchesUnit;
  });

  // 計算全體統計數據
  const totalCount = activeLogs.length;
  const correctCount = activeLogs.filter((l) => l.isCorrect).length;
  const avgScore = totalCount > 0 ? Math.round(activeLogs.reduce((acc, l) => acc + l.score, 0) / totalCount) : 0;
  const misconceptionCount = totalCount - correctCount;

  // 迷失概念分析計算 (僅在 appliedClass, appliedTimeRange 等已確認生效條件變動時計算)
  const top6Misconceptions = useMemo(() => {
    const now = new Date();
    
    // 依據「已確認生效的分析條件」篩選紀錄
    const filtered = activeLogs.filter((log) => {
      // 班級過濾
      if (appliedClass !== 'ALL' && log.className !== appliedClass) {
        return false;
      }

      // 時間過濾
      if (appliedTimeRange === '7DAYS') {
        const logDate = new Date(log.date);
        const diffDays = (now.getTime() - logDate.getTime()) / (1000 * 3600 * 24);
        if (diffDays > 7) return false;
      } else if (appliedTimeRange === '30DAYS') {
        const logDate = new Date(log.date);
        const diffDays = (now.getTime() - logDate.getTime()) / (1000 * 3600 * 24);
        if (diffDays > 30) return false;
      } else if (appliedTimeRange === '90DAYS') {
        const logDate = new Date(log.date);
        const diffDays = (now.getTime() - logDate.getTime()) / (1000 * 3600 * 24);
        if (diffDays > 90) return false;
      } else if (appliedTimeRange === 'CUSTOM') {
        if (appliedStartDate && log.date < appliedStartDate) return false;
        if (appliedEndDate && log.date > appliedEndDate) return false;
      }

      // 僅分析有迷思概念的紀錄（排除答對或無迷思）
      return !log.isCorrect && log.misconception && !log.misconception.includes('無迷思');
    });

    // 統計迷思次數
    const countsMap: Record<string, { count: number; unit: string }> = {};
    filtered.forEach((log) => {
      const concept = log.misconception.trim();
      if (!countsMap[concept]) {
        countsMap[concept] = { count: 0, unit: log.unit };
      }
      countsMap[concept].count += 1;
    });

    const totalMisconceptionOccurrences = filtered.length;

    // 排序並取前 6 名
    const sorted = Object.entries(countsMap)
      .map(([concept, data]) => {
        const preset = PRESET_MISCONCEPTIONS.find((p) => p.concept === concept);
        return {
          concept,
          count: data.count,
          unit: data.unit,
          percentage: totalMisconceptionOccurrences > 0 ? Math.round((data.count / totalMisconceptionOccurrences) * 100) : 0,
          description: preset?.description || '學生對此單元之核心概念缺乏正確認知。',
          correctConcept: preset?.correct_concept || '應引導學生釐清生理機制之真正生理目的與發生條件。',
        };
      })
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);

    return {
      totalAnalyzedLogs: filtered.length,
      top6: sorted,
    };
  }, [activeLogs, appliedClass, appliedTimeRange, appliedStartDate, appliedEndDate]);

  // 匯出 CSV
  const handleExportCSV = () => {
    if (filteredLogs.length === 0) return;

    const headers = ['測驗日期', '班級', '座號', '測驗單元', '分數', '迷思概念診斷'];
    const rows = filteredLogs.map((l) => [
      `"${l.date}"`,
      `"${l.className}"`,
      `"${l.seatNo}"`,
      `"${l.unit}"`,
      l.score,
      `"${l.misconception.replace(/"/g, '""')}"`,
    ]);

    const csvContent = '\uFEFF' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `學生測驗診斷紀錄_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-5">
      {/* Overview Statistics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500">已測驗總次數</p>
            <h3 className="text-2xl font-extrabold text-slate-800 mt-0.5">{totalCount} <span className="text-xs font-normal text-slate-500">次</span></h3>
          </div>
          <div className="w-10 h-10 rounded-lg bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600">
            <GraduationCap className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500">平均測驗得分</p>
            <h3 className="text-2xl font-extrabold text-indigo-600 mt-0.5">{avgScore} <span className="text-xs font-normal text-slate-500">分</span></h3>
          </div>
          <div className="w-10 h-10 rounded-lg bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-600">
            <TrendingUp className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500">觀念全對次數</p>
            <h3 className="text-2xl font-extrabold text-emerald-600 mt-0.5">{correctCount} <span className="text-xs font-normal text-slate-500">次</span></h3>
          </div>
          <div className="w-10 h-10 rounded-lg bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-600">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500">偵測出迷思次數</p>
            <h3 className="text-2xl font-extrabold text-amber-600 mt-0.5">{misconceptionCount} <span className="text-xs font-normal text-slate-500">次</span></h3>
          </div>
          <div className="w-10 h-10 rounded-lg bg-amber-50 border border-amber-100 flex items-center justify-center text-amber-600">
            <AlertTriangle className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Filter and Table Card */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
        {/* Table Controls / Filters Bar */}
        <div className="p-4 sm:p-5 border-b border-slate-200 space-y-3.5 bg-slate-50/50">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Table className="w-4 h-4 text-indigo-600" />
              <h2 className="text-base font-bold text-slate-800">學生測驗診斷歷程表</h2>
              <span className="px-2 py-0.5 rounded-full bg-slate-200/80 text-slate-700 text-xs font-semibold">
                共 {filteredLogs.length} 筆資料
              </span>
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              {/* 按鈕：迷失概念分析 */}
              <button
                type="button"
                id="btn-open-misconception-analytics"
                onClick={handleOpenModal}
                className="flex-1 sm:flex-none px-3.5 py-1.5 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white rounded-lg text-xs font-bold transition shadow-sm flex items-center justify-center gap-1.5"
              >
                <PieChart className="w-4 h-4 text-amber-100" />
                <span>迷失概念分析</span>
              </button>

              <button
                type="button"
                id="btn-export-csv"
                onClick={handleExportCSV}
                disabled={filteredLogs.length === 0}
                className="flex-1 sm:flex-none px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition shadow-sm flex items-center justify-center gap-1.5 disabled:opacity-50"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                <span>匯出 CSV</span>
              </button>

              {onClearLogs && logs.length > 0 && (
                <button
                  type="button"
                  id="btn-clear-logs"
                  onClick={onClearLogs}
                  className="px-2.5 py-1.5 bg-rose-50 border border-rose-200 hover:bg-rose-100 text-rose-700 rounded-lg text-xs font-semibold transition flex items-center gap-1"
                  title="清空紀錄"
                >
                  <Trash2 className="w-3.5 h-3.5 text-rose-600" />
                  <span className="hidden sm:inline">清空歷程</span>
                </button>
              )}
            </div>
          </div>

          {/* Filter selects and Search box */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {/* Search Input */}
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="搜尋班級、座號、迷思關鍵字..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full bg-white border border-slate-200 rounded-lg pl-9 pr-3 py-1.5 text-xs text-slate-800 focus:outline-none focus:border-indigo-500 shadow-sm"
              />
            </div>

            {/* Class Filter (701~709) */}
            <div className="flex items-center gap-1.5">
              <Filter className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <select
                id="filter-class-select"
                value={selectedClassFilter}
                onChange={(e) => setSelectedClassFilter(e.target.value)}
                className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-800 focus:outline-none focus:border-indigo-500 shadow-sm"
              >
                <option value="ALL">所有班級 (701 ~ 709)</option>
                {classesList.map((cls) => (
                  <option key={cls} value={cls}>
                    {cls} 班
                  </option>
                ))}
              </select>
            </div>

            {/* Unit Filter */}
            <div className="flex items-center gap-1.5">
              <select
                id="filter-unit-select"
                value={selectedUnitFilter}
                onChange={(e) => setSelectedUnitFilter(e.target.value)}
                className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-800 focus:outline-none focus:border-indigo-500 shadow-sm"
              >
                <option value="ALL">所有課綱單元</option>
                {CURRICULUM_DOCS.map((doc) => (
                  <option key={doc.id} value={doc.unit}>
                    {doc.unit}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Results Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="bg-slate-100/80 border-b border-slate-200 text-slate-700 font-bold">
                <th className="py-3 px-4 w-40 whitespace-nowrap">
                  <div className="flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-slate-500" />
                    <span>測驗日期</span>
                  </div>
                </th>
                <th className="py-3 px-4 w-24 text-center whitespace-nowrap">班級</th>
                <th className="py-3 px-4 w-24 text-center whitespace-nowrap">座號</th>
                <th className="py-3 px-4 w-28 text-center whitespace-nowrap">分數</th>
                <th className="py-3 px-4 min-w-[280px]">迷思概念</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-14 text-center text-slate-400">
                    <p className="text-sm font-bold text-slate-600">目前尚無學生測驗診斷歷程紀錄</p>
                    <p className="text-xs text-slate-400 mt-1 max-w-md mx-auto">
                      當學生於前台完成題目診斷測驗後，測驗日期、班級、座號、分數與迷思概念將即時紀錄並呈現於此表中。
                    </p>
                  </td>
                </tr>
              ) : (
                filteredLogs.map((log, idx) => (
                  <tr
                    key={log.id || idx}
                    className="hover:bg-indigo-50/40 transition-colors group text-slate-800"
                  >
                    <td className="py-3 px-4 text-xs font-semibold text-slate-600 whitespace-nowrap">
                      {log.date}
                    </td>

                    <td className="py-3 px-4 text-center font-mono font-extrabold text-indigo-900 bg-indigo-50/30 rounded">
                      {log.className}
                    </td>

                    <td className="py-3 px-4 text-center font-mono font-extrabold text-slate-800">
                      {log.seatNo}
                    </td>

                    <td className="py-3 px-4 text-center">
                      <span
                        className={`inline-flex items-center justify-center px-2.5 py-1 rounded-md text-xs font-extrabold ${
                          log.score >= 80
                            ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                            : log.score >= 60
                            ? 'bg-amber-100 text-amber-800 border border-amber-200'
                            : 'bg-rose-100 text-rose-800 border border-rose-200'
                        }`}
                      >
                        {log.score} 分
                      </span>
                    </td>

                    <td className="py-3 px-4">
                      {log.isCorrect || log.misconception.includes('無迷思') ? (
                        <div className="flex items-center gap-1.5 text-emerald-700 font-semibold text-xs">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                          <span>無迷思 (觀念正確)</span>
                          <span className="text-[11px] text-slate-400 font-normal ml-1">
                            [{log.unit}]
                          </span>
                        </div>
                      ) : (
                        <div className="space-y-0.5">
                          <div className="flex items-start gap-1.5 text-rose-700 font-bold text-xs sm:text-sm">
                            <XCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                            <span>{log.misconception}</span>
                          </div>
                          <p className="text-[11px] text-slate-500 font-medium pl-5">
                            單元：{log.unit}
                          </p>
                        </div>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal: 迷失概念分析 Dashboard */}
      {isAnalyticsModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 z-50 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-4xl w-full p-5 sm:p-6 space-y-5 shadow-2xl border border-slate-200 my-auto">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-100 pb-3.5">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-600 shadow-sm">
                  <PieChart className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                    學生迷失概念診斷分析報告
                    <span className="px-2 py-0.5 rounded text-xs bg-amber-100 text-amber-800 font-bold border border-amber-200">
                      Top 6 排行榜
                    </span>
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    請選擇特定的班級與時間區間，點擊【確定進行分析】按鈕後將即時匯出前 6 大迷失概念。
                  </p>
                </div>
              </div>

              <button
                onClick={() => setIsAnalyticsModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-100 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Filter Control Section with Explicit Confirm Button */}
            <div className="bg-slate-50 border border-slate-200 p-4 rounded-xl space-y-3">
              <div className="flex items-center justify-between">
                <div className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                  <Filter className="w-3.5 h-3.5 text-indigo-600" />
                  <span>分析篩選條件設定（設定完成後請點擊右側確定按鈕）：</span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end">
                {/* 1. 選擇特定班級 */}
                <div className="lg:col-span-4">
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    1. 選擇特定班級
                  </label>
                  <select
                    id="select-analytics-class"
                    value={draftClass}
                    onChange={(e) => setDraftClass(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs font-bold text-slate-800 focus:outline-none focus:border-indigo-500 shadow-sm"
                  >
                    <option value="ALL">所有班級 (全校/全年級)</option>
                    {classesList.map((cls) => (
                      <option key={cls} value={cls}>
                        {cls} 班
                      </option>
                    ))}
                  </select>
                </div>

                {/* 2. 選擇時間區間 */}
                <div className="lg:col-span-4">
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    2. 選擇特定時間區間
                  </label>
                  <select
                    id="select-analytics-timerange"
                    value={draftTimeRange}
                    onChange={(e: any) => setDraftTimeRange(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs font-bold text-slate-800 focus:outline-none focus:border-indigo-500 shadow-sm"
                  >
                    <option value="ALL">全部時間</option>
                    <option value="7DAYS">近 7 天</option>
                    <option value="30DAYS">近 30 天</option>
                    <option value="90DAYS">近 90 天</option>
                    <option value="CUSTOM">自訂日期區間</option>
                  </select>
                </div>

                {/* 3. 確定進行分析按鈕 */}
                <div className="lg:col-span-4">
                  <button
                    type="button"
                    id="btn-confirm-misconception-analysis"
                    onClick={handleConfirmAnalysis}
                    className="w-full py-2 px-4 bg-indigo-600 hover:bg-indigo-700 active:scale-[0.98] text-white rounded-lg text-xs font-bold transition shadow-md flex items-center justify-center gap-1.5"
                  >
                    <Check className="w-4 h-4 text-emerald-300" />
                    <span>確定進行分析</span>
                  </button>
                </div>

                {/* 自訂日期區間 (選填) */}
                {draftTimeRange === 'CUSTOM' && (
                  <div className="lg:col-span-12 grid grid-cols-2 gap-3 pt-1 border-t border-slate-200 mt-1">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 mb-1">開始日期</label>
                      <input
                        type="date"
                        value={draftStartDate}
                        onChange={(e) => setDraftStartDate(e.target.value)}
                        className="w-full bg-white border border-slate-300 rounded px-2.5 py-1.5 text-xs text-slate-800"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 mb-1">結束日期</label>
                      <input
                        type="date"
                        value={draftEndDate}
                        onChange={(e) => setDraftEndDate(e.target.value)}
                        className="w-full bg-white border border-slate-300 rounded px-2.5 py-1.5 text-xs text-slate-800"
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Top 6 Analytics Output */}
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 border-b border-slate-100 pb-2">
                <h4 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                  <BarChart2 className="w-4 h-4 text-amber-600" />
                  當前分析結果：學生最常陷入的前 6 大迷失概念
                </h4>
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
                  <span className="px-2 py-0.5 bg-indigo-50 text-indigo-700 border border-indigo-100 rounded">
                    班級：{appliedClass === 'ALL' ? '所有班級' : `${appliedClass}班`}
                  </span>
                  <span className="px-2 py-0.5 bg-slate-100 text-slate-700 rounded">
                    時間：{appliedTimeRange === 'ALL' ? '全部時間' : appliedTimeRange === '7DAYS' ? '近7天' : appliedTimeRange === '30DAYS' ? '近30天' : appliedTimeRange === '90DAYS' ? '近90天' : '自訂區間'}
                  </span>
                  <span>(總計 {top6Misconceptions.totalAnalyzedLogs} 筆迷思紀錄)</span>
                </div>
              </div>

              {top6Misconceptions.top6.length === 0 ? (
                <div className="bg-slate-50 border border-dashed border-slate-300 rounded-xl p-8 text-center text-slate-500">
                  <AlertTriangle className="w-8 h-8 text-amber-500 mx-auto mb-2" />
                  <p className="text-sm font-bold">在已確認的班級與時間區間內，尚無迷失概念紀錄</p>
                  <p className="text-xs text-slate-400 mt-1">請調整上方的班級與時間條件，並按下【確定進行分析】按鈕。</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {top6Misconceptions.top6.map((item, index) => (
                    <div
                      key={index}
                      className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm space-y-3 hover:border-amber-300 transition relative overflow-hidden"
                    >
                      {/* Top Rank Badge */}
                      <div className="flex items-center justify-between">
                        <span className="px-2.5 py-0.5 rounded bg-amber-100 text-amber-900 text-xs font-black border border-amber-200 flex items-center gap-1">
                          <Award className="w-3.5 h-3.5 text-amber-600" />
                          NO. {index + 1}
                        </span>
                        <span className="text-xs font-bold text-slate-500">
                          累積 {item.count} 人次陷入 ({item.percentage}%)
                        </span>
                      </div>

                      {/* Title & Unit */}
                      <div>
                        <span className="text-[10px] font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-100">
                          {item.unit}
                        </span>
                        <h5 className="text-xs sm:text-sm font-extrabold text-rose-700 mt-1.5 leading-snug">
                          ❌ {item.concept}
                        </h5>
                      </div>

                      {/* Percentage Bar */}
                      <div className="space-y-1">
                        <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                          <div
                            className="bg-gradient-to-r from-amber-500 to-rose-500 h-2 rounded-full transition-all duration-500"
                            style={{ width: `${Math.max(item.percentage, 10)}%` }}
                          />
                        </div>
                      </div>

                      {/* Guidance Box */}
                      <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-200 text-xs space-y-1">
                        <p className="text-slate-600 font-medium">
                          <span className="font-bold text-slate-800">💡 觀念導正：</span>
                          {item.correctConcept}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Footer Actions */}
            <div className="flex justify-end pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsAnalyticsModalOpen(false)}
                className="px-5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition"
              >
                關閉分析報告
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
