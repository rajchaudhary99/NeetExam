import api from './client'

export const mistakesApi = {
  list: (resolved?: boolean) => api.get('/mistakes', { params: resolved !== undefined ? { resolved } : {} }),
  update: (id: string, data: { category?: string; personalNote?: string; isResolved?: boolean }) =>
    api.patch(`/mistakes/${id}`, data),
  delete: (id: string) => api.delete(`/mistakes/${id}`),
}

export const practiceApi = {
  generate: (subject: number, chapter?: string, count = 10, difficulty = 'Mixed') =>
    api.post('/practice/generate', { subject, chapter, count, difficulty }),
  submit: (data: {
    subject: number; chapter?: string; mode: string;
    totalQuestions: number; correctAnswers: number; durationSeconds: number;
    questionIds: string[]; answers: Record<string, number>;
  }) => api.post('/practice/submit', data),
  history: () => api.get('/practice/history'),
}

export const learningApi = {
  getSyllabus: () => api.get('/learning/syllabus'),
  updateChapter: (subject: number, chapter: string, data: { isCompleted?: boolean; isBookmarked?: boolean }) =>
    api.patch('/learning/chapter', { subject, chapter, ...data }),
}

export const feedbackApi = {
  getTestFeedback: (attemptId: string) => api.get(`/feedback/test/${attemptId}`),
}
