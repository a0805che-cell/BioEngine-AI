/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { DiagnosticQuestion, TeacherSettings, QuizDiagnosticRecord } from './types';
import { Header } from './components/Header';
import { QuizTesterTab } from './components/QuizTesterTab';
import { TeacherAdminConsole } from './components/TeacherAdminConsole';
import { Sparkles, Dna, Leaf } from 'lucide-react';

export default function App() {
  const [activeTab, setActiveTab] = useState<string>('quiz');
  const [currentQuestion, setCurrentQuestion] = useState<DiagnosticQuestion | null>(null);

  const [teacherSettings, setTeacherSettings] = useState<TeacherSettings>({
    unit: '光合作用與養分合成',
    misconceptions: [
      '植物夜間只進行呼吸作用，白天只進行光合作用不進行呼吸作用',
      '光合作用的主要目的是幫助人類與動物製造氧氣',
      '光反應在白天發生，暗反應（碳反應）只在夜間發生',
    ],
    contextStyle: 'sustainability',
    difficulty: 'medium',
    bloomsLevel: '分析',
    sustainabilityTopic: '日月潭外來種生態平衡',
    customPrompt: '',
  });

  // Quiz diagnostic logs state - Only real student test submissions
  const [quizLogs, setQuizLogs] = useState<QuizDiagnosticRecord[]>(() => {
    try {
      const saved = localStorage.getItem('real_quiz_diagnostic_history_v3');
      if (saved) {
        return JSON.parse(saved);
      }
    } catch (e) {
      console.error(e);
    }
    return [];
  });

  // Persist quiz logs to localStorage
  useEffect(() => {
    try {
      localStorage.setItem('real_quiz_diagnostic_history_v3', JSON.stringify(quizLogs));
    } catch (e) {
      console.error(e);
    }
  }, [quizLogs]);

  const handleRecordQuizLog = (newLog: Omit<QuizDiagnosticRecord, 'id'>) => {
    const fullLog: QuizDiagnosticRecord = {
      ...newLog,
      id: `real-log-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
    };
    setQuizLogs((prev) => [fullLog, ...prev]);
  };

  const handleClearLogs = () => {
    setQuizLogs([]);
  };

  const handleQuestionGenerated = (question: DiagnosticQuestion) => {
    setCurrentQuestion(question);
  };

  const handleSendToQuiz = (question: DiagnosticQuestion) => {
    setCurrentQuestion(question);
    setActiveTab('quiz');
  };

  return (
    <div className="flex flex-col md:flex-row h-screen w-full bg-slate-100 text-slate-800 font-sans overflow-hidden selection:bg-indigo-500/20 selection:text-indigo-900">
      {/* Sidebar + Top Navigation Header */}
      <Header activeTab={activeTab} setActiveTab={setActiveTab} />

      {/* Main Content Workspace */}
      <main className="flex-1 flex flex-col min-w-0 overflow-y-auto">
        <div className="flex-1 p-3 sm:p-5 lg:p-6 space-y-5 max-w-[1600px] w-full mx-auto">
          {activeTab === 'quiz' && (
            <QuizTesterTab
              currentQuestion={currentQuestion}
              teacherSettings={teacherSettings}
              onQuestionGenerated={handleQuestionGenerated}
              onGoToGenerator={() => setActiveTab('teacher')}
              onRecordQuizLog={handleRecordQuizLog}
            />
          )}

          {activeTab === 'teacher' && (
            <TeacherAdminConsole
              onQuestionGenerated={handleQuestionGenerated}
              onSendToQuiz={handleSendToQuiz}
              currentQuestion={currentQuestion}
              teacherSettings={teacherSettings}
              onUpdateTeacherSettings={setTeacherSettings}
              quizLogs={quizLogs}
              onClearLogs={handleClearLogs}
              onGoToQuiz={() => setActiveTab('quiz')}
            />
          )}
        </div>

        {/* Footer */}
        <footer className="bg-white border-t border-slate-200 py-3.5 px-6 text-xs text-slate-500 shrink-0">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Dna className="w-4 h-4 text-emerald-600" />
              <span className="font-semibold text-slate-700">
                台灣國中生物 108 課綱診斷出題引擎
              </span>
              <span>• FastAPI Python + Bloom's Taxonomy + 地方永續生態</span>
            </div>

            <div className="flex items-center gap-3 text-slate-500">
              <span className="flex items-center gap-1 text-emerald-700 font-medium">
                <Leaf className="w-3.5 h-3.5" /> 地方永續發展教育 (SDGs)
              </span>
              <span>•</span>
              <span className="flex items-center gap-1 text-indigo-600 font-medium">
                <Sparkles className="w-3.5 h-3.5" /> Gemini 3.6 Flash / FastAPI
              </span>
            </div>
          </div>
        </footer>
      </main>
    </div>
  );
}
