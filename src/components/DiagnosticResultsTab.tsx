import React, { useState } from 'react';
import { QuizDiagnosticRecord } from '../types';
import { CURRICULUM_DOCS } from '../data/curriculumData';
import {
  Table,
  Search,
  Filter,
  FileSpreadsheet,
  Trash2,
  RefreshCw,
  TrendingUp,
  AlertTriangle,
  CheckCircle2,
  GraduationCap,
  Calendar,
  XCircle,
  RotateCcw,
} from 'lucide-react';

interface DiagnosticResultsTabProps {
  logs: QuizDiagnosticRecord[];
  onClearLogs?: () => void;
}

export const DiagnosticResultsTab: React.FC<DiagnosticResultsTabProps> = ({
  logs,
  onClearLogs,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedClassFilter, setSelectedClassFilter] = useState('ALL');
  const [selectedUnitFilter, setSelectedUnitFilter] = useState('ALL');

  const classesList = ['701', '702', '703', '704', '705', '706', '707', '708', '709'];

  // Filter logs based on search, class, and unit
  const filteredLogs = logs.filter((log) => {
    const matchesSearch =
      log.className.includes(searchTerm) ||
      log.seatNo.includes(searchTerm) ||
      log.unit.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.misconception.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesClass = selectedClassFilter === 'ALL' || log.className === selectedClassFilter;
    const matchesUnit = selectedUnitFilter === 'ALL' || log.unit === selectedUnitFilter;

    return matchesSearch && matchesClass && matchesUnit;
  });

  // Calculate statistics
  const totalCount = logs.length;
  const correctCount = logs.filter((l) => l.isCorrect).length;
  const avgScore = totalCount > 0 ? Math.round(logs.reduce((acc, l) => acc + l.score, 0) / totalCount) : 0;
  const misconceptionCount = totalCount - correctCount;

  // Export to CSV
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

              <button
                type="button"
                id="btn-reset-gen-limits"
                onClick={() => {
                  if (window.confirm('確定要重置所有學生的 12 小時試題生成限制嗎？')) {
                    localStorage.removeItem('diagnostic_quiz_generation_records');
                    alert('已成功重置學生 12 小時生成試題限制紀錄！');
                  }
                }}
                className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold transition border border-slate-200 flex items-center gap-1"
                title="重置學生 12 小時生成試題限制"
              >
                <RotateCcw className="w-3.5 h-3.5 text-slate-600" />
                <span className="hidden sm:inline">重置 12h 生成限制</span>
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

        {/* Results Table - Strictly complying with requested columns */}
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
                      系統已開啟即時抓取功能。當學生於前台完成題目診斷測驗後，測驗日期、班級、座號、分數與迷思概念將即時紀錄並呈現於此表中。
                    </p>
                  </td>
                </tr>
              ) : (
                filteredLogs.map((log, idx) => (
                  <tr
                    key={log.id || idx}
                    className="hover:bg-indigo-50/40 transition-colors group text-slate-800"
                  >
                    {/* 1. 測驗日期 */}
                    <td className="py-3 px-4 text-xs font-semibold text-slate-600 whitespace-nowrap">
                      {log.date}
                    </td>

                    {/* 2. 班級 (只呈現數字) */}
                    <td className="py-3 px-4 text-center font-mono font-extrabold text-indigo-900 bg-indigo-50/30 rounded">
                      {log.className}
                    </td>

                    {/* 3. 座號 (只呈現數字) */}
                    <td className="py-3 px-4 text-center font-mono font-extrabold text-slate-800">
                      {log.seatNo}
                    </td>

                    {/* 4. 分數 */}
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

                    {/* 5. 迷思概念 */}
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
    </div>
  );
};
