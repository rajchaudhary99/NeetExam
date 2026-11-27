import type { MockTest, TestAttempt, TestResult } from '@/types'
import api from './client'

export const testsApi = {
  list: () => api.get<MockTest[]>('/tests'),

  get: (id: string) => api.get<MockTest>(`/tests/${id}`),

  generate: (payload: {
    subject: number
    chapter?: string
    questionCount: number
    durationMinutes: number
    difficulty?: string
    testType?: string
    incorrectQuestionIds?: string[]
  }) => api.post<MockTest>('/tests/generate', payload),

  submit: (testId: string, payload: {
    answers: Record<string, number>
    mcqAnswers?: Record<string, number[]>
    markedForReview: string[]
    questionTimings: Record<string, number>
    startedAt: string
  }) => api.post<TestResult>(`/tests/${testId}/submit`, payload),

  getResult: (attemptId: string) => api.get<TestResult>(`/tests/attempts/${attemptId}/result`),

  myAttempts: () => api.get<TestAttempt[]>('/tests/attempts/me'),

  uploadPaper: (file: File, testCode: string) => {
    const form = new FormData()
    form.append('file', file)
    form.append('testCode', testCode)
    return api.post<{ testCode: string; questionCount: number }>('/tests/upload-paper', form)
  },

  getPaperQuestions: (testCode: string) =>
    api.get<{ testCode: string; questionCount: number }>(`/tests/paper/${testCode}`),

  createMockFromPaper: (testCode: string, subject?: number, durationMinutes = 180) =>
    api.post<MockTest>(`/tests/paper/${testCode}/mock-test`, { subject, durationMinutes }),
}

export const analyticsApi = {
  me: () => api.get<import('@/types').StudentAnalytics>('/analytics/me'),
  revisionPlan: () => api.get<import('@/types').RevisionPlan>('/analytics/revision-plan'),
  markReviewed: (payload: { chapter: string; subject: number; confidenceRating: number; note?: string }) =>
    api.post('/analytics/revision-plan/review', payload),
}
