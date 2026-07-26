import React, { useState } from 'react';
import { DiagnosticQuestion, TeacherSettings, QuizDiagnosticRecord } from '../types';
import { QuestionGeneratorTab } from './QuestionGeneratorTab';
import { KnowledgeBaseTab } from './KnowledgeBaseTab';
import { PythonScriptTab } from './PythonScriptTab';
import { DiagnosticResultsTab } from './DiagnosticResultsTab';
import { Sparkles, BookOpen, Code2, ClipboardList, Settings } from 'lucide-react';

interface TeacherAdminConsoleProps {
  onQuestionGenerated: (q: DiagnosticQuestion) => void;
  onSendToQuiz: (q: DiagnosticQuestion) => void;
  currentQuestion: DiagnosticQuestion | null;
  teacherSettings?: TeacherSettings;
  onUpdateTeacherSettings?: (settings: TeacherSettings) => void;
  quizLogs?: QuizDiagnosticRecord[];
  onClearLogs?: () => void;
}

export const TeacherAdminConsole: React.FC<TeacherAdminConsoleProps> = ({
  onQuestionGenerated,
  onSendToQuiz,
  currentQuestion,
  teacherSettings,
  onUpdateTeacherSettings,
  quizLogs = [],
  onClearLogs,
}) => {
  const [adminSubTab, setAdminSubTab] = useState<'generator' | 'results' | 'knowledge' | 'python'>('generator');

  const subTabs = [
    { id: 'generator' as const, label: '診斷出題控制台', icon: Sparkles },
    { id: 'results' as const, label: '測驗診斷結果', icon: ClipboardList },
    { id: 'knowledge' as const, label: 'RAG 知識庫管理', icon: BookOpen },
    { id: 'python' as const, label: 'Python 核心程式碼', icon: Code2 },
  ];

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


