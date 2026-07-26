import React, { useState, useEffect } from 'react';
import { DiagnosticQuestion, TeacherSettings, QuizDiagnosticRecord } from '../types';
import { CURRICULUM_DOCS, PRESET_MISCONCEPTIONS } from '../data/curriculumData';
import {
  CheckCircle2,
  XCircle,
  AlertTriangle,
  RefreshCcw,
  Loader2,
  Award,
  Lightbulb,
  BookOpen,
  Sparkles,
  ArrowRight,
  Trophy,
  RotateCcw,
  ShieldCheck,
  User,
} from 'lucide-react';

const CLASSES = ['701', '702', '703', '704', '705', '706', '707', '708', '709'];
const SEATS = Array.from({ length: 35 }, (_, i) => String(i + 1).padStart(2, '0'));

const formatSocraticFeedback = (misc: string | null, rawExp: string) => {
  const cleanExp = (rawExp || '')
    .replace(/正確答案為\s*[A-D][。,\s]*/g, '')
    .replace(/選項\s*[A-D][：:\s\w\u4e00-\u9fa5]*[；;。]?/g, '')
    .trim();

  return `思考引導：發現你目前思考時可能落入了迷思『${misc || '觀念需補強'}』。\n\n🤔 【蘇格拉底式思考引導】\n請仔細想想：生物進行此生理作用的核心目的為何？在不同環境條件下，細胞的基礎代謝會停止嗎？\n\n💡 【關鍵觀念導正】\n${cleanExp}\n\n👉 請仔細閱讀上述觀念與引導後，點擊下方「重新選擇選項」按鈕再次作答！`;
};

interface QuizTesterTabProps {
  currentQuestion: DiagnosticQuestion | null;
  teacherSettings?: TeacherSettings;
  onQuestionGenerated?: (q: DiagnosticQuestion) => void;
  onGoToGenerator?: () => void;
  onRecordQuizLog?: (log: Omit<QuizDiagnosticRecord, 'id'>) => void;
}

export const QuizTesterTab: React.FC<QuizTesterTabProps> = ({
  currentQuestion,
  teacherSettings,
  onQuestionGenerated,
  onRecordQuizLog,
}) => {
  const [selectedUnit, setSelectedUnit] = useState<string>(teacherSettings?.unit || '光合作用與養分合成');
  const [selectedClass, setSelectedClass] = useState<string>('701');
  const [selectedSeat, setSelectedSeat] = useState<string>('01');
  const [activeQuestion, setActiveQuestion] = useState<DiagnosticQuestion | null>(currentQuestion);
  const [selectedOption, setSelectedOption] = useState<'A' | 'B' | 'C' | 'D' | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [genError, setGenError] = useState<string | null>(null);

  // Sync selectedUnit when teacherSettings.unit updates from Teacher Console
  useEffect(() => {
    if (teacherSettings?.unit) {
      setSelectedUnit(teacherSettings.unit);
    }
  }, [teacherSettings?.unit]);
  
  // Unit progression & scoring state
  const [questionCount, setQuestionCount] = useState<number>(1);
  const [isCompleted, setIsCompleted] = useState<boolean>(false);
  const [attemptCount, setAttemptCount] = useState<number>(1); // 當前題目嘗試次數 (1, 2, 3, 4...)
  const [questionScores, setQuestionScores] = useState<Record<number, number>>({});
  const [questionAttempts, setQuestionAttempts] = useState<Record<number, number>>({});
  const [recordedMisconceptions, setRecordedMisconceptions] = useState<string[]>([]);
  const [isLoggedThisRun, setIsLoggedThisRun] = useState<boolean>(false);

  const [testResult, setTestResult] = useState<{
    isCorrect: boolean;
    diagnosedMisconception?: string | null;
    feedback: string;
    earnedScore?: number;
  } | null>(null);

  // Helper score calculator according to rules:
  // 第1次答對: 20分; 第2次: 15分; 第3次: 10分; 第4次: 5分; 5次以上/未答對: 0分
  const getScoreForAttempt = (attempts: number): number => {
    if (attempts === 1) return 20;
    if (attempts === 2) return 15;
    if (attempts === 3) return 10;
    if (attempts === 4) return 5;
    return 0;
  };

  // Calculate accumulated score
  const totalScore: number = (Object.values(questionScores) as number[]).reduce(
    (acc, curr) => acc + curr,
    0
  );

  // Sync external currentQuestion when updated externally
  useEffect(() => {
    if (currentQuestion) {
      setActiveQuestion(currentQuestion);
      setSelectedOption(null);
      setTestResult(null);
      setAttemptCount(1);
    }
  }, [currentQuestion]);

  const handleUnitChange = (newUnit: string) => {
    setSelectedUnit(newUnit);
    setQuestionCount(1);
    setIsCompleted(false);
    setAttemptCount(1);
    setQuestionScores({});
    setQuestionAttempts({});
    setRecordedMisconceptions([]);
    setIsLoggedThisRun(false);
    setActiveQuestion(null);
    setSelectedOption(null);
    setTestResult(null);
    setGenError(null);
  };

  const handleGenerateQuestion = async (overrideCount?: number) => {
    setGenerating(true);
    setGenError(null);
    setSelectedOption(null);
    setTestResult(null);
    setAttemptCount(1);

    const targetCount = overrideCount || questionCount;

    // Use Teacher Console's configured misconceptions if unit matches, or fallback to preset list for the unit
    const activeMisconceptions =
      teacherSettings && teacherSettings.unit === selectedUnit && teacherSettings.misconceptions.length > 0
        ? teacherSettings.misconceptions
        : PRESET_MISCONCEPTIONS.filter((m) => m.unit === selectedUnit).map((m) => m.concept);

    // Apply Teacher Console settings (Teacher Control Priority)
    const contextStyleMap = {
      experiment: '國中生物探究實驗情境（如葉片澱粉測試、水草冒泡）',
      daily: '日常生活現象與農業應用素養情境',
      chart: '圖表數據分析與對照組實驗探究',
      general: '國中生常見生活觀察',
    };

    const contextStyleText =
      teacherSettings?.contextStyle
        ? contextStyleMap[teacherSettings.contextStyle]
        : '國中生物探究實驗情境與日常生活現象素養題';

    const difficultyText = teacherSettings?.difficulty || 'medium';
    const customPromptText = teacherSettings?.customPrompt || '';

    try {
      const response = await fetch('/api/generate-question', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          unit: selectedUnit,
          misconceptions: activeMisconceptions.length > 0 ? activeMisconceptions : ['對該生物單元的常見概念有誤解'],
          context_style: contextStyleText,
          difficulty: difficultyText,
          custom_prompt: customPromptText,
        }),
      });

      const resData = await response.json();
      if (resData.success && resData.data) {
        setActiveQuestion(resData.data);
        if (onQuestionGenerated) {
          onQuestionGenerated(resData.data);
        }
      } else {
        const errorMsg =
          typeof resData.error === 'string' && (resData.error.includes('{') || resData.error.includes('quota'))
            ? '系統 AI 流量較高，請重試或切換單元產出診斷試題。'
            : resData.error || '生成題目失敗，請重試';
        setGenError(errorMsg);
      }
    } catch (err) {
      console.error(err);
      setGenError('網絡請求發生異常，請點擊「生成診斷試題」重試');
    } finally {
      setGenerating(false);
    }
  };

  const handleCompleteAndRecordLog = () => {
    setIsCompleted(true);

    if (!isLoggedThisRun && onRecordQuizLog) {
      const now = new Date();
      const formattedDate = `${now.getFullYear()}/${String(now.getMonth() + 1).padStart(2, '0')}/${String(
        now.getDate()
      ).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

      const uniqueMisconceptions = Array.from(new Set(recordedMisconceptions)).filter(Boolean);
      const misconceptionSummary =
        uniqueMisconceptions.length > 0
          ? uniqueMisconceptions.join('； ')
          : '無迷思 (觀念正確)';

      onRecordQuizLog({
        date: formattedDate,
        className: selectedClass, // 僅呈現數字，例如 "701"
        seatNo: selectedSeat, // 僅呈現數字，例如 "01"
        unit: selectedUnit,
        score: totalScore, // 全數 5 題測驗完成後的最終總分
        misconception: misconceptionSummary,
        isCorrect: totalScore === 100,
      });
      setIsLoggedThisRun(true);
    }
  };

  const handleNextQuestion = () => {
    if (!testResult || !testResult.isCorrect) return;

    if (questionCount >= 5) {
      handleCompleteAndRecordLog();
    } else {
      const nextCount = questionCount + 1;
      setQuestionCount(nextCount);
      handleGenerateQuestion(nextCount);
    }
  };

  const handleRestartUnit = () => {
    setQuestionCount(1);
    setIsCompleted(false);
    setAttemptCount(1);
    setQuestionScores({});
    setQuestionAttempts({});
    setRecordedMisconceptions([]);
    setIsLoggedThisRun(false);
    setSelectedOption(null);
    setTestResult(null);
    handleGenerateQuestion(1);
  };

  const handleSelectOption = async (optionKey: 'A' | 'B' | 'C' | 'D') => {
    if (!activeQuestion || submitting || testResult !== null) return;
    setSelectedOption(optionKey);
    setSubmitting(true);
    setTestResult(null);

    let resIsCorrect = false;
    let resMisconception: string | null = null;
    let resFeedback = '';

    try {
      const response = await fetch('/api/diagnose-answer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: activeQuestion,
          selectedOption: optionKey,
        }),
      });

      const data = await response.json();
      if (data.success) {
        resIsCorrect = data.isCorrect;
        resMisconception = data.diagnosedMisconception;
        resFeedback = data.feedback;
      } else {
        resIsCorrect = optionKey === activeQuestion.correct_answer;
        const mappedMisc =
          activeQuestion.misconception_distractor_mapping?.[optionKey] ||
          activeQuestion.targeted_misconception;
        resMisconception = resIsCorrect ? null : mappedMisc;
        resFeedback = resIsCorrect
          ? '太棒了！觀念非常清晰，完全掌握了 108 國中生物的核心觀念！'
          : formatSocraticFeedback(mappedMisc, activeQuestion.explanation);
      }
    } catch (err) {
      console.error(err);
      resIsCorrect = optionKey === activeQuestion.correct_answer;
      resMisconception = resIsCorrect ? null : activeQuestion.targeted_misconception;
      const mappedMisc =
        activeQuestion.misconception_distractor_mapping?.[optionKey] ||
        activeQuestion.targeted_misconception;
      resFeedback = resIsCorrect
        ? '回答正確！觀念非常清晰！'
        : formatSocraticFeedback(mappedMisc, activeQuestion.explanation);
    } finally {
      const qEarnedScore = resIsCorrect ? getScoreForAttempt(attemptCount) : 0;

      if (resIsCorrect) {
        const nextScores = { ...questionScores, [questionCount]: qEarnedScore };
        const nextAttempts = { ...questionAttempts, [questionCount]: attemptCount };
        setQuestionScores(nextScores);
        setQuestionAttempts(nextAttempts);
      } else {
        const misc = resMisconception || activeQuestion.targeted_misconception;
        if (misc) {
          setRecordedMisconceptions((prev) => [...prev, misc]);
        }
      }

      setTestResult({
        isCorrect: resIsCorrect,
        diagnosedMisconception: resMisconception,
        feedback: resFeedback,
        earnedScore: qEarnedScore,
      });
      setSubmitting(false);
    }
  };

  const handleResetQuiz = () => {
    setSelectedOption(null);
    setTestResult(null);
    setAttemptCount((prev) => prev + 1); // 增加重新作答嘗試次數
  };

  return (
    <div className="max-w-4xl mx-auto space-y-5">
      {/* Unit Selector & Generator Control Header */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 shadow-sm space-y-4">
        {/* Student Class (701~709) & Seat (01~35) Selection Area */}
        <div className="bg-slate-50/70 border border-slate-200 rounded-lg p-3.5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/60 pb-2">
            <div className="flex items-center gap-2">
              <User className="w-4 h-4 text-indigo-600" />
              <span className="text-xs sm:text-sm font-bold text-slate-800">學生基本資料</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 bg-indigo-100 border border-indigo-200 text-indigo-800 text-xs font-bold rounded-md">
                已選擇：{selectedClass} 班 {selectedSeat} 號
              </span>
              <div className="flex items-center gap-1.5 px-3 py-1 bg-amber-50 border border-amber-300 rounded-md shadow-sm text-amber-900 font-extrabold text-xs sm:text-sm">
                <Award className="w-4 h-4 text-amber-600" />
                <span>測驗分數：</span>
                <span className="text-sm sm:text-base font-black text-indigo-700">{totalScore}</span>
                <span className="text-[11px] text-slate-500 font-normal">/ 100 分</span>
              </div>
            </div>
          </div>

          {/* 下拉選單：班級 (701~709) 與座號 (01~35) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div className="space-y-1">
              <label htmlFor="select-class-dropdown" className="block text-xs font-bold text-slate-700">
                班級選單 (701 ~ 709)：
              </label>
              <select
                id="select-class-dropdown"
                value={selectedClass}
                onChange={(e) => setSelectedClass(e.target.value)}
                className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs sm:text-sm font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 shadow-sm transition"
              >
                {CLASSES.map((cls) => (
                  <option key={cls} value={cls}>
                    {cls} 班
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label htmlFor="select-seat-dropdown" className="block text-xs font-bold text-slate-700">
                座號選單 (01 ~ 35)：
              </label>
              <select
                id="select-seat-dropdown"
                value={selectedSeat}
                onChange={(e) => setSelectedSeat(e.target.value)}
                className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs sm:text-sm font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 shadow-sm transition"
              >
                {SEATS.map((seat) => (
                  <option key={seat} value={seat}>
                    {seat} 號
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 font-bold shrink-0">
              <BookOpen className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm sm:text-base font-bold text-slate-800">學生自主測驗與診斷</h2>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-bold">
                  <ShieldCheck className="w-3 h-3 text-emerald-600" />
                  教師控制權同步
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                已依據教師管理控制台設定選擇「{selectedUnit}」與 {teacherSettings?.misconceptions.length || 0} 項目標迷思概念，點擊「生成診斷試題」獲取即時診斷。
              </p>
            </div>
          </div>

          {/* Unit Picker & Generate Button */}
          <div className="flex flex-wrap items-center gap-2">
            <select
              id="select-quiz-unit"
              value={selectedUnit}
              onChange={(e) => handleUnitChange(e.target.value)}
              className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs sm:text-sm font-semibold text-slate-800 focus:outline-none focus:border-indigo-500 transition"
            >
              {CURRICULUM_DOCS.map((doc) => (
                <option key={doc.id} value={doc.unit}>
                  {doc.unit}
                </option>
              ))}
            </select>

            <button
              id="btn-quiz-generate"
              onClick={() => handleGenerateQuestion(1)}
              disabled={generating}
              className="flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 active:scale-[0.99] text-white rounded-lg text-xs sm:text-sm font-bold transition shadow disabled:opacity-50"
            >
              {generating ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>生成試題中...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 text-amber-300" />
                  <span>生成診斷試題</span>
                </>
              )}
            </button>
          </div>
        </div>

        {genError && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700">
            {genError}
          </div>
        )}
      </div>

      {/* Completion Banner View */}
      {isCompleted ? (
        <div className="bg-white border border-indigo-200 rounded-xl p-6 sm:p-8 text-center space-y-6 shadow-lg max-w-2xl mx-auto my-4 relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-2 bg-gradient-to-r from-emerald-400 via-indigo-500 to-amber-400" />
          <div className="w-16 h-16 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-500 mx-auto shadow-sm">
            <Trophy className="w-8 h-8" />
          </div>
          <div className="space-y-2">
            <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300 text-xs font-bold inline-block">
              5/5 題試題診斷完畢
            </span>
            <h3 className="text-xl sm:text-2xl font-black text-slate-800 tracking-tight">
              恭喜完成【{selectedUnit}】自主模擬
            </h3>
            <p className="text-slate-600 text-xs sm:text-sm max-w-md mx-auto leading-relaxed">
              恭喜【<span className="font-bold text-indigo-700">{selectedClass} 班 {selectedSeat} 號</span>】學生完成本單元全數 5 題 108 課綱素養診斷試題！
            </p>
          </div>

          {/* 5題總分加總亮點卡片 */}
          <div className="bg-gradient-to-br from-indigo-50 to-amber-50/60 border border-indigo-200 rounded-2xl p-5 space-y-2 shadow-sm">
            <div className="text-xs font-bold text-indigo-800 uppercase tracking-wide">
              5 題測驗加總總分 (Quiz Total Score)
            </div>
            <div className="flex items-baseline justify-center gap-1">
              <span className="text-4xl sm:text-5xl font-black text-indigo-700 tracking-tight">{totalScore}</span>
              <span className="text-base sm:text-lg font-bold text-slate-500">/ 100 分</span>
            </div>
            <p className="text-xs text-slate-500 font-medium">
              {totalScore >= 80
                ? '🎉 觀念極度清晰，展現高超生物學科素養！'
                : totalScore >= 60
                ? '👍 表現良好，部分題目經重新作答後順利釐清概念！'
                : '💪 建議參閱教師觀念釐清與 RAG 知識庫進行重點複習！'}
            </p>
          </div>

          {/* 歷程登錄採樣狀態提示 */}
          <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 flex items-center justify-center gap-2 text-emerald-800 text-xs sm:text-sm font-bold shadow-2xs">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>本次 5 題測驗最終採樣結果（總分 {totalScore} 分）已自動登錄至教師控制台【學生測驗診斷歷程表】</span>
          </div>

          {/* 各題分數與嘗試紀錄 */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-left space-y-3">
            <h4 className="text-xs font-bold text-slate-700 flex items-center gap-1.5 border-b border-slate-200 pb-2">
              <Award className="w-4 h-4 text-indigo-600" />
              各題分數與作答嘗試紀錄 (Per-Question Breakdown)
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs">
              {[1, 2, 3, 4, 5].map((qNum) => {
                const qScore = questionScores[qNum] ?? 0;
                const qAtt = questionAttempts[qNum] ?? 1;
                return (
                  <div key={qNum} className="bg-white border border-slate-200 rounded-lg p-2.5 text-center shadow-2xs space-y-1">
                    <div className="text-slate-500 font-bold">第 {qNum} 題</div>
                    <div className="text-sm font-black text-indigo-600">{qScore} 分</div>
                    <div className="text-[10px] text-slate-500">
                      {qAtt === 1 ? '第 1 次答對' : `第 ${qAtt} 次答對`}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* 計分規則註解 */}
            <div className="pt-2 text-[11px] text-slate-500 space-y-1 border-t border-slate-200/80">
              <div className="font-bold text-slate-700">💡 計分規則說明：</div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1 text-[10px] text-slate-600">
                <span>• 第 1 次就答對：20 分</span>
                <span>• 重新作答第 2 次：15 分</span>
                <span>• 重新作答第 3 次：10 分</span>
                <span>• 重新作答第 4 次：5 分</span>
              </div>
            </div>
          </div>

          <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
            <button
              id="btn-restart-unit"
              onClick={handleRestartUnit}
              className="flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 active:scale-[0.99] text-white rounded-lg text-xs sm:text-sm font-bold transition shadow"
            >
              <RotateCcw className="w-4 h-4" />
              <span>再次挑戰本單元 (5題)</span>
            </button>
          </div>
        </div>
      ) : !activeQuestion ? (
        /* Empty State */
        <div className="bg-white border border-dashed border-slate-300 rounded-xl p-8 sm:p-10 text-center space-y-4 shadow-sm max-w-2xl mx-auto my-4">
          <div className="w-14 h-14 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 mx-auto">
            <Award className="w-7 h-7" />
          </div>
          <div className="space-y-1.5">
            <h3 className="text-base sm:text-lg font-bold text-slate-800">尚未載入測驗試題</h3>
            <p className="text-slate-500 text-xs sm:text-sm max-w-md mx-auto leading-relaxed">
              請上方選擇 108 國中生物單元，點擊「生成診斷試題」，系統將利用 RAG 課綱資料庫為你即時產出包含迷思誘答選項的診斷題目。
            </p>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Quiz Card */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-md space-y-6 text-slate-800">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-3 py-1 rounded bg-indigo-50 border border-indigo-200 text-indigo-700 text-xs font-bold">
                  {activeQuestion.unit || selectedUnit}
                </span>
                <span className="px-2.5 py-0.5 rounded bg-slate-100 border border-slate-200 text-slate-700 text-xs font-bold">
                  第 {questionCount} / 5 題
                </span>
                <span className="px-2.5 py-0.5 rounded bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold">
                  {attemptCount === 1
                    ? '第 1 次作答 (答對給 20 分)'
                    : `重新作答第 ${attemptCount} 次 (答對給 ${getScoreForAttempt(attemptCount)} 分)`}
                </span>
              </div>

              {/* Header Buttons: 重新作答 */}
              <div className="flex items-center gap-2">
                <button
                  id="btn-reset-quiz"
                  onClick={handleResetQuiz}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 border border-slate-200 transition"
                >
                  <RefreshCcw className="w-3.5 h-3.5" />
                  <span>重新作答</span>
                </button>
              </div>
            </div>

            {/* Question Text */}
            <div className="bg-slate-50 p-5 rounded-lg border border-slate-200 shadow-sm">
              <p className="text-slate-800 text-base sm:text-lg leading-relaxed font-bold whitespace-pre-line">
                {activeQuestion.question}
              </p>
            </div>

            {/* Option Selection */}
            <div className="space-y-3">
              {(['A', 'B', 'C', 'D'] as const).map((key) => {
                const isSelected = selectedOption === key;
                const optionText = activeQuestion.options[key];

                return (
                  <button
                    key={key}
                    type="button"
                    id={`quiz-option-${key}`}
                    disabled={submitting || testResult !== null}
                    onClick={() => handleSelectOption(key)}
                    className={`w-full text-left p-4 rounded-lg border transition-all flex items-start justify-between gap-3 shadow-sm ${
                      isSelected
                        ? 'bg-indigo-50/90 border-2 border-indigo-600 text-indigo-950 font-medium'
                        : 'bg-white border-slate-200 text-slate-700 hover:border-indigo-300 hover:bg-slate-50/60'
                    } ${submitting || testResult !== null ? 'cursor-default' : 'cursor-pointer'}`}
                  >
                    <div className="flex items-start gap-3">
                      <span
                        className={`w-7 h-7 rounded-md flex items-center justify-center font-bold text-sm shrink-0 mt-0.5 ${
                          isSelected
                            ? 'bg-indigo-600 text-white shadow-sm'
                            : 'bg-slate-100 text-slate-600 border border-slate-200'
                        }`}
                      >
                        {key}
                      </span>
                      <span className="text-sm sm:text-base font-medium pt-0.5 leading-normal">
                        {optionText}
                      </span>
                    </div>

                    {isSelected && submitting && (
                      <div className="shrink-0 flex items-center gap-1.5 text-xs font-bold text-indigo-600 bg-indigo-100/70 px-2.5 py-1 rounded border border-indigo-200">
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>診斷中...</span>
                      </div>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Loading Indicator Notice */}
            {submitting && (
              <div className="p-4 bg-indigo-50 border border-indigo-200 rounded-lg flex items-center justify-center gap-2 text-indigo-700 text-xs sm:text-sm font-semibold animate-pulse">
                <Loader2 className="w-4 h-4 animate-spin text-indigo-600" />
                <span>AI 診斷引擎正在即時分析選項思維與迷思誤區...</span>
              </div>
            )}
          </div>

          {/* Diagnosis Report Output */}
          {testResult && (
            <div
              className={`border rounded-xl p-6 space-y-4 shadow-lg transition-all ${
                testResult.isCorrect
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
                  : 'bg-amber-50 border-amber-300 text-amber-950'
              }`}
            >
              <div className="flex items-center justify-between pb-3 border-b border-slate-200/60">
                <div className="flex items-center gap-2">
                  {testResult.isCorrect ? (
                    <>
                      <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0" />
                      <div>
                        <h3 className="text-lg font-bold text-emerald-800">回答正確！觀念極佳</h3>
                        <p className="text-xs text-emerald-700">
                          {questionCount < 5
                            ? '已成功解鎖「產生下題」按鈕，點擊右上角繼續下一題測驗！'
                            : '此為本單元第 5 題，點擊「完成本單元模擬」即可查看成果！'}
                        </p>
                      </div>
                    </>
                  ) : (
                    <>
                      <XCircle className="w-6 h-6 text-amber-600 shrink-0" />
                      <div>
                        <h3 className="text-lg font-bold text-amber-800">
                          回答錯誤 • 觸發迷思概念診斷
                        </h3>
                        <p className="text-xs text-amber-700">
                          請閱讀下方診斷建議並點擊「重新作答」以修正觀念。
                        </p>
                      </div>
                    </>
                  )}
                </div>

                {testResult.isCorrect ? (
                  <span className="text-xs font-bold px-2.5 py-1 rounded bg-emerald-100 border border-emerald-300 text-emerald-800 shrink-0">
                    正確答案：{activeQuestion.correct_answer}
                  </span>
                ) : (
                  <span className="text-xs font-bold px-2.5 py-1 rounded bg-amber-100 border border-amber-300 text-amber-800 shrink-0">
                    答案未公開 • 請閱讀引導後重選
                  </span>
                )}
              </div>

              {testResult.isCorrect && testResult.earnedScore !== undefined && (
                <div className="bg-emerald-100/90 border border-emerald-300 p-3 rounded-lg flex flex-wrap items-center justify-between gap-2 text-emerald-950 font-bold text-xs sm:text-sm shadow-2xs">
                  <span className="flex items-center gap-1.5">
                    <Award className="w-4 h-4 text-emerald-700" />
                    本題得分：+{testResult.earnedScore} 分（第 {attemptCount} 次作答正確）
                  </span>
                  <span className="bg-emerald-200/80 px-2.5 py-0.5 rounded border border-emerald-300">
                    目前 5 題累計總分：{totalScore} 分
                  </span>
                </div>
              )}

              {!testResult.isCorrect && testResult.diagnosedMisconception && (
                <div className="bg-amber-100/80 border border-amber-300 p-4 rounded-lg space-y-1">
                  <span className="text-[11px] font-bold text-amber-800 uppercase tracking-wider flex items-center gap-1">
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-700" />
                    陷入的思維誤區 (Diagnosed Misconception)
                  </span>
                  <p className="text-base font-bold text-amber-950">
                    『{testResult.diagnosedMisconception}』
                  </p>
                </div>
              )}

              {/* Detailed Advice / Clarification */}
              <div className="bg-white p-5 rounded-lg border border-slate-200 space-y-2 shadow-sm">
                <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                  <Lightbulb className="w-4 h-4 text-amber-500" />
                  生物教師觀念釐清與引導 (Teacher Feedback)
                </h4>
                <p className="text-slate-800 text-sm leading-relaxed whitespace-pre-line font-medium">
                  {testResult.feedback}
                </p>
              </div>

              {/* Bottom Action Prompts */}
              {testResult.isCorrect ? (
                <div className="pt-2 flex justify-end">
                  <button
                    id="btn-next-question-bottom"
                    onClick={handleNextQuestion}
                    className="flex items-center gap-2 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] text-white rounded-lg text-xs sm:text-sm font-bold transition shadow"
                  >
                    <span>{questionCount >= 5 ? '完成本單元自主模擬 🎉' : '解答正確！產生下一題'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <div className="pt-2 flex justify-end">
                  <button
                    id="btn-reselect-question-bottom"
                    onClick={handleResetQuiz}
                    className="flex items-center gap-2 px-5 py-2.5 bg-amber-600 hover:bg-amber-700 active:scale-[0.98] text-white rounded-lg text-xs sm:text-sm font-bold transition shadow"
                  >
                    <RefreshCcw className="w-4 h-4" />
                    <span>閱讀引導完畢，重新選擇選項（第 {attemptCount + 1} 次嘗試）</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};



