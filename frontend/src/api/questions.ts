import type { Question, Subject } from '@/types'
import api from './client'

export const questionsApi = {
  list: (subject?: Subject, chapter?: string) =>
    api.get<Question[]>('/questions', { params: { subject, chapter } }),

  get: (id: string) => api.get<Question>(`/questions/${id}`),

  create: (data: Omit<Question, 'id'>) => api.post<Question>('/questions', data),

  update: (id: string, data: Partial<Question>) =>
    api.put<Question>(`/questions/${id}`, data),

  delete: (id: string) => api.delete(`/questions/${id}`),

  uploadImage: (id: string, file: File) => {
    const form = new FormData()
    form.append('file', file)
    return api.post<{ imageUrl: string }>(`/questions/${id}/image`, form)
  },
}
