export type Subject = 0 | 1 | 2 // Physics=0, Chemistry=1, Biology=2

export type Role = 'Student' | 'Admin'

export interface User {
  id: string
  name: string
  email: string
  role: Role
  profileImageUrl?: string
}

export interface Question {
  id: string
  subject: Subject
  chapter: string
  text: string
  options: string[]
  correctOption: number
  correctOptions: number[]   // MCQ: all correct indices; SCQ: [correctOption]
  questionType: 'SCQ' | 'MCQ'
  explanation?: string
  imageUrl?: string
}

export interface MockTest {
  id: string
  title: string
  durationMinutes: number
  questions: Question[]
  createdAt: string
  testType: string
  difficulty?: string
}

export interface TestAttempt {
  id: string
  testId: string
  userId: string
  answers: Record<string, number>
  score: number
  totalQuestions: number
  correctCount: number
  incorrectCount: number
  skippedCount: number
  startedAt: string
  submittedAt: string
}

export interface SubjectBreakdown {
  subject: string
  total: number
  correct: number
  incorrect: number
  skipped: number
  accuracy: number
  score: number
}

export interface ChapterBreakdown {
  chapter: string
  subject: string
  total: number
  correct: number
  incorrect: number
  skipped: number
  accuracy: number
  status: 'Strong' | 'Average' | 'Weak'
}

export interface QuestionReview {
  questionId: string
  questionNumber: number
  subject: string
  chapter: string
  text: string
  options: string[]
  correctOption: number
  correctOptions: number[]
  questionType: 'SCQ' | 'MCQ'
  givenAnswer: number | null
  givenAnswers: number[] | null
  isCorrect: boolean
  wasSkipped: boolean
  wasMarkedForReview: boolean
  timeSpentSeconds: number
  explanation?: string
  mistakeCategory: string
}

export interface TimeOutlier {
  questionId: string
  questionNumber: number
  chapter: string
  timeSpentSeconds: number
  isCorrect: boolean
}

export interface TestResult {
  attemptId: string
  testId: string
  testTitle: string
  totalQuestions: number
  correctCount: number
  incorrectCount: number
  skippedCount: number
  rawScore: number
  maxScore: number
  percentage: number
  durationSeconds: number
  avgTimePerQuestion: number
  subjectBreakdown: SubjectBreakdown[]
  chapterBreakdown: ChapterBreakdown[]
  questionReviews: QuestionReview[]
  slowQuestions: TimeOutlier[]
  startedAt: string
  submittedAt: string
}

export interface AuthTokens {
  accessToken: string
  refreshToken: string
}

export interface SubjectAnalytics {
  subject: string
  totalQuestions: number
  correctCount: number
  accuracy: number
  level: 'Strong' | 'Average' | 'Weak'
}

export interface ChapterAnalytics {
  chapter: string
  subject: string
  totalQuestions: number
  correctCount: number
  accuracy: number
  attemptCount: number
  level: 'Strong' | 'Average' | 'Weak'
}

export interface AttemptTrend {
  index: number
  label: string
  rawScore: number
  maxScore: number
  percentage: number
  submittedAt: string
}

export interface RevisionTask {
  chapter: string
  subject: string
  accuracy: number
  level: 'Weak' | 'Average' | 'Strong'
  priority: 'High' | 'Medium' | 'Low'
  reason: string
  nextReviewAt: string | null
  reviewIntervalDays: number
  suggestedQuestions: number
  suggestedDifficulty: string
  confidenceRating: number
  note: string | null
}

export interface HeatmapDay {
  date: string
  count: number
}

export interface SubjectStreak {
  subject: string
  streakDays: number
}

export interface RevisionPlan {
  studyStreakDays: number
  todayTaskCount: number
  overdueTasks: number
  adaptiveDifficulty: string
  rollingAccuracy: number
  todayTasks: RevisionTask[]
  upcomingTasks: RevisionTask[]
  masteredChapters: RevisionTask[]
  weeklyGoal: number
  weeklyCompleted: number
  studyHeatmap: HeatmapDay[]
  subjectStreaks: SubjectStreak[]
}

export interface StudentAnalytics {
  totalAttempts: number
  overallAccuracy: number
  bestScore: number
  bestScoreMax: number
  trendVsLast: number
  subjectBreakdown: SubjectAnalytics[]
  weakChapters: ChapterAnalytics[]
  strongChapters: ChapterAnalytics[]
  scoreTrend: AttemptTrend[]
}
