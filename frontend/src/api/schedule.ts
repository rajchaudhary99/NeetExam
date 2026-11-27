import api from './client'

export interface TestScheduleDto {
  id: string
  testCode: string
  testType: string
  testDate: string
  physicsTopics: string
  chemistryTopics: string
  botanyTopics: string
  zoologyTopics: string
  isFullSyllabus: boolean
  isPast: boolean
  isUpcoming: boolean
  daysUntil: number
}

export const scheduleApi = {
  getAll: () => api.get<TestScheduleDto[]>('/schedule'),
  getUpcoming: () => api.get<TestScheduleDto[]>('/schedule/upcoming'),
}
