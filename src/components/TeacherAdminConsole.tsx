import React, { useState } from 'react';
import { DiagnosticQuestion, TeacherSettings, QuizDiagnosticRecord } from '../types';
import { QuestionGeneratorTab } from './QuestionGeneratorTab';
import { KnowledgeBaseTab } from './KnowledgeBaseTab';
import { PythonScriptTab } from './PythonScriptTab';
import { DiagnosticResultsTab } from './DiagnosticResultsTab';
import {
  Sparkles,
  BookOpen,
  Code2,
  ClipboardList,
  Settings,
  Lock,
  KeyRound,
  Eye,
  EyeOff,
  ShieldCheck,
  LogOut,
  ArrowRight,
} from 'lucide-react';

interface TeacherAdminConsoleProps {
  onQuestionGenerated: (q: DiagnosticQuestion) => void;
  onSendToQuiz: (q: DiagnosticQuestion) => void;
  currentQuestion: DiagnosticQuestion | null;
  teacherSettings?: TeacherSettings;
  onUpdateTeacherSettings?: (settings: TeacherSettings) => void;
  quizLogs?: QuizDiagnosticRecord[];
  onClearLogs?: () => void;
  onGoToQuiz?: () => void;
}

export const TeacherAdminConsole: React.FC<TeacherAdminConsoleProps> = ({
  onQuestionGenerated,
  onSendToQuiz,
  currentQuestion,
  teacherSettings,
  onUpdateTeacherSettings,
  quizLogs = [],
  onClearLogs,
  onGoToQuiz,
}) => {
  const [adminSubTab, setAdminSubTab] = useState<'generator' | 'results' | 'knowledge' | 'python'>('generator');

  // Password Protection State
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem('teacher_console_auth') === 'true';
    } catch {
      return false;
    }
  });
  const [passwordInput, setPasswordInput] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string>('');

  const handlePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (passwordInput.trim() === 'bio1234') {
      setIsAuthenticated(true);
      setErrorMessage('');
      try {
        sessionStorage.setItem('teacher_console_auth', 'true');
      } catch (err) {
        console.error(err);
      }
    } else {
      setErrorMessage('密碼錯誤！請輸入正確的教師管理控制台密碼 (預設密碼：bio1234)');
    }
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    setPasswordInput('');
    setErrorMessage('');
    try {
      sessionStorage.removeItem('teacher_console_auth');
    } catch (err) {
      console.error(err);
    }
  };

  const subTabs = [
    { id: 'generator' as const, label: '診斷出題控制台', icon: Sparkles },
    { id: 'results' as const, label: '測驗診斷結果', icon: ClipboardList },
    { id: 'knowledge' as const, label: 'RAG 知識庫管理', icon: BookOpen },
    { id: 'python' as const, label: 'Python 核心程式碼', icon: Code2 },
  ];

  if (!isAuthenticated) {
    return (
      <div className="max-w-md mx-auto my-12 p-6 sm:p-8 bg-white border border-slate-200 rounded-2xl shadow-xl space-y-6 relative overflow-hidden">
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500" />

        <div className="text-center space-y-3">
          <div className="w-16 h-16 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 mx-auto shadow-sm">
            <Lock className="w-8 h-8" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-800">教師管理控制台身分驗證</h2>
            <p className="text-xs text-slate-500 mt-1">
              此區域為命題與後台系統，進入前請輸入教師驗證密碼
            </p>
          </div>
        </div>

        <form onSubmit={handlePasswordSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700 flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <KeyRound className="w-3.5 h-3.5 text-indigo-600" /> 教師通行密碼
              </span>
              <span className="text-[11px] font-semibold text-slate-400">預設密碼：bio1234</span>
            </label>
            <div className="relative">
              <input
                id="input-teacher-password"
                type={showPassword ? 'text' : 'password'}
                value={passwordInput}
                onChange={(e) => {
                  setPasswordInput(e.target.value);
                  if (errorMessage) setErrorMessage('');
                }}
                placeholder="請輸入密碼 (預設: bio1234)"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition"
                autoFocus
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {errorMessage && (
              <p className="text-xs font-semibold text-red-600 bg-red-50 border border-red-200 rounded-lg p-2.5 mt-2">
                {errorMessage}
              </p>
            )}
          </div>

          <button
            id="btn-verify-teacher-password"
            type="submit"
            className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-indigo-600 hover:bg-indigo-700 active:scale-[0.98] text-white rounded-xl text-sm font-bold transition shadow-md shadow-indigo-200"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>驗證身分並進入控制台</span>
          </button>
        </form>

        {onGoToQuiz && (
          <div className="pt-2 border-t border-slate-100 text-center">
            <button
              onClick={onGoToQuiz}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-slate-800 transition py-1"
            >
              <span>返回學生自主測驗</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Teacher Admin Console Top Bar & Sub-Navigation */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 shadow-sm">
              <Settings className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-bold text-slate-800 tracking-tight">教師管理控制台</h1>
                <span className="px-2 py-0.5 rounded bg-indigo-50 border border-indigo-200 text-indigo-700 text-[11px] font-bold">
                  後台系統
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                管理診斷命題引擎、檢視學生測驗診斷歷程表、108 課綱知識庫及 Python RAG 後端程式碼。
              </p>
            </div>
          </div>

          <button
            id="btn-logout-teacher-console"
            onClick={handleLogout}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-lg text-xs font-bold transition border border-slate-200 shrink-0 self-start sm:self-center"
          >
            <LogOut className="w-3.5 h-3.5 text-slate-500" />
            <span>鎖定控制台</span>
          </button>
        </div>

        {/* Sub-Tabs Selector Bar */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
          {subTabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = adminSubTab === tab.id;
            return (
              <button
                key={tab.id}
                id={`admin-subtab-${tab.id}`}
                onClick={() => setAdminSubTab(tab.id)}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-all whitespace-nowrap ${
                  isActive
                    ? 'bg-indigo-600 text-white shadow-sm ring-2 ring-indigo-300'
                    : 'bg-slate-50 hover:bg-slate-100 text-slate-600 border border-slate-200'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-slate-500'}`} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Sub-Tab Content View */}
      <div>
        {adminSubTab === 'generator' && (
          <QuestionGeneratorTab
            onQuestionGenerated={onQuestionGenerated}
            onSendToQuiz={onSendToQuiz}
            initialQuestion={currentQuestion}
            teacherSettings={teacherSettings}
            onUpdateTeacherSettings={onUpdateTeacherSettings}
          />
        )}

        {adminSubTab === 'results' && (
          <DiagnosticResultsTab
            logs={quizLogs}
            onClearLogs={onClearLogs}
          />
        )}

        {adminSubTab === 'knowledge' && <KnowledgeBaseTab />}

        {adminSubTab === 'python' && <PythonScriptTab />}
      </div>
    </div>
  );
};


