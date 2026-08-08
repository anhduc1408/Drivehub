// c:\Code\DoAn\frontend\src\services\theory.service.ts
import axios from 'axios';
import httpClient from '@/lib/httpClient';
import type { ApiResponse } from '@/types';
import type { Question, QuestionType, RawQuestion, ExamConfig, ExamResultRequest, ExamResult } from '@/types/theory';

export const theoryService = {
  async getQuestionsByType(type: QuestionType): Promise<Question[]> {
    const response = await axios.get<RawQuestion[]>('https://taplai.com/jshuy/600cau2025/get_question.php', {
      params: {
        category: type,
      },
    });

    const list = Array.isArray(response.data) ? response.data : [];

    return list.map((q) => {
      const correct = q.answers?.find((a) => a.correct)?.text || '';
      const wrongs = q.answers?.filter((a) => !a.correct).map((a) => a.text) || [];
      const imageUrl = q.hinhanhq
        ? (q.hinhanhq.startsWith('http') ? q.hinhanhq : `https://taplai.com${q.hinhanhq}`)
        : null;

      return {
        id: q.number,
        content: q.question,
        correct_answer: correct,
        wrong_answers: wrongs,
        explanation: q.explanation,
        image_url: imageUrl,
        is_critical: q.category?.includes('diem-liet') || false,
        question_type: q.category || '',
      };
    });
  },

  async getMotorbikeQuestionIds(): Promise<number[]> {
    const res = await httpClient.get<ApiResponse<number[]>>('/theory/motorbike-question-ids');
    return res.data.result || [];
  },

  async getExamConfig(category: string): Promise<ExamConfig> {
    const res = await httpClient.get<ApiResponse<ExamConfig>>(`/theory/exam-config/${category}`);
    return res.data.result!;
  },

  async submitExamResult(payload: ExamResultRequest): Promise<ExamResult> {
    const res = await httpClient.post<ApiResponse<ExamResult>>('/theory/exam-results', payload);
    return res.data.result!;
  },

  async getExamHistory(): Promise<ExamResult[]> {
    const res = await httpClient.get<ApiResponse<ExamResult[]>>('/theory/exam-results/history');
    return res.data.result || [];
  },

  async getExamResultDetails(examResultId: number): Promise<ExamResult> {
    const res = await httpClient.get<ApiResponse<ExamResult>>(`/theory/exam-results/${examResultId}`);
    return res.data.result!;
  },
};

