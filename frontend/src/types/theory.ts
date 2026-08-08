// c:\Code\DoAn\frontend\src\types\theory.ts

export interface Question {
  id: number;
  content: string;
  correct_answer: string;
  wrong_answers: string[];
  explanation: string | null;
  image_url: string | null;
  is_critical: boolean;
  question_type: string;
}

export type QuestionType =
  | 'all'
  | 'diem-liet'
  | 'khai-niem'
  | 'ky-thuat'
  | 'cau-tao'
  | 'bien-bao'
  | 'tinh-huong'
  | 'van-hoa';

export interface RawAnswer {
  text: string;
  correct: boolean;
}

export interface RawQuestion {
  number: number;
  question: string;
  category: string;
  answers: RawAnswer[];
  explanation: string | null;
  hinhanhq: string | null;
  hinhanhqAlt: string | null;
}

export interface ExamConfig {
  randomQuestions: number;
  timeLimit: number;
  passingScore: number;
  totalQuestions: number;
}

export interface ExamAnswer {
  questionId: number;
  selectedAnswer: string | null;
}

export interface ExamResultRequest {
  category: string;
  totalQuestions: number;
  correctAnswers: number;
  score: number;
  duration: number;
  isPassed: boolean;
  failedByCritical: boolean;
  answers: ExamAnswer[];
}

export interface ExamResult {
  examResultId: number;
  category: string;
  totalQuestions: number;
  correctAnswers: number;
  score: number;
  duration: number;
  isPassed: boolean;
  failedByCritical: boolean;
  createdAt: string;
  answers?: ExamAnswer[];
}
