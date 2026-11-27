import api from './client'

export const adminApi = {
  getUsers: () => api.get<AdminUser[]>('/admin/users'),
  deleteUser: (id: string) => api.delete(`/admin/users/${id}`),
  getAttempts: () => api.get<AdminAttempt[]>('/admin/attempts'),
  getAttemptResult: (attemptId: string) => api.get<import('@/types').TestResult>(`/admin/attempts/${attemptId}/result`),
}

export interface AdminUser {
  id: string
  name: string
  email: string
  createdAt: string
  testsTaken: number
  lastActive: string | null
}

export interface AdminAttempt {
  attemptId: string
  testTitle: string
  studentName: string
  studentEmail: string
  score: number
  maxScore: number
  percentage: number
  correctCount: number
  incorrectCount: number
  skippedCount: number
  totalQuestions: number
  submittedAt: string
}
