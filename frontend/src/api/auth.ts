import type { AuthTokens, User } from '@/types'
import api from './client'

export const authApi = {
  login: (email: string, password: string) =>
    api.post<AuthTokens>('/auth/login', { email, password }),

  register: (name: string, email: string, password: string) =>
    api.post<AuthTokens>('/auth/register', { name, email, password }),

  me: () => api.get<User>('/auth/me'),

  refresh: (refreshToken: string) =>
    api.post<AuthTokens>('/auth/refresh', { refreshToken }),

  logout: (refreshToken: string) =>
    api.post('/auth/logout', { refreshToken }),
}
