export interface DiagnosticQuestion {
  id?: string;
  question: string;
  options: {
    A: string;
    B: string;
    C: string;
    D: string;
  };
  correct_answer: 'A' | 'B' | 'C' | 'D';
  targeted_misconception: string;
  explanation: string;
  scope_check: string;
  misconception_distractor_mapping?: {
    [key in 'A' | 'B' | 'C' | 'D']?: string;
  };
  unit?: string;
  difficulty?: string;
  retrieved_context?: string[];
}

export interface CurriculumDoc {
  id: string;
  unit: string;
  title: string;
  content: string;
  junior_high_boundaries: string[];
  senior_high_prohibited_topics: string[];
}

export interface MisconceptionItem {
  id: string;
  unit: string;
  concept: string;
  description: string;
  correct_concept: string;
}

export interface GenerateRequest {
  unit: string;
  misconceptions: string[];
  context_style?: 'experiment' | 'daily' | 'chart' | 'general';
  difficulty?: 'easy' | 'medium' | 'hard';
  custom_prompt?: string;
  count?: number;
}

export interface TestAttempt {
  question: DiagnosticQuestion;
  selectedOption: 'A' | 'B' | 'C' | 'D';
  isCorrect: boolean;
  diagnosedMisconception?: string;
  feedback: string;
}

export interface TeacherSettings {
  unit: string;
  misconceptions: string[];
  contextStyle: 'experiment' | 'daily' | 'chart' | 'general';
  difficulty: 'easy' | 'medium' | 'hard';
  customPrompt: string;
}

export interface QuizDiagnosticRecord {
  id: string;
  date: string;
  unit: string;
  className: string; // 班級數字，例如 "701"
  seatNo: string; // 座號數字，例如 "01"
  score: number; // 0 ~ 100
  misconception: string; // 迷思概念說明或 "無迷思（觀念正確）"
  isCorrect: boolean;
  questionSnippet?: string;
  selectedOption?: string;
}

