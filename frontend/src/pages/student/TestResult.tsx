import type { ChapterBreakdown, TestResult } from '@/types'
import { feedbackApi } from '@/api/learning'
import { useQuery } from '@tanstack/react-query'
import {
  AlertCircle, BookOpen, CheckCircle, Clock, MinusCircle,
  RotateCcw, Sparkles, Target, TrendingUp, XCircle, Zap, Atom, Dna,
  Lightbulb, ArrowRight, BookMarked, ChevronDown, ChevronUp
} from 'lucide-react'
import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'

type Tab = 'summary' | 'chapters' | 'review' | 'feedback' | 'suggestions'

const SUBJECT_ICONS: Record<string, React.ElementType> = {
  Physics: Zap, Chemistry: Atom, Biology: Dna,
}
const SUBJECT_COLORS: Record<string, { text: string; bg: string; border: string; ring: string }> = {
  Physics:   { text: 'text-sky-600',   bg: 'bg-sky-50',   border: 'border-sky-100',   ring: 'ring-sky-400' },
  Chemistry: { text: 'text-emerald-600', bg: 'bg-emerald-50', border: 'border-emerald-100', ring: 'ring-emerald-400' },
  Biology:   { text: 'text-rose-600',   bg: 'bg-rose-50',   border: 'border-rose-100',   ring: 'ring-rose-400' },
}

function fmt(secs: number) {
  if (secs < 60) return `${secs}s`
  return `${Math.floor(secs / 60)}m ${secs % 60}s`
}

function AccuracyBar({ value, color }: { value: number; color: string }) {
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 h-1.5 rounded-full bg-slate-100 overflow-hidden">
        <div className={`h-full rounded-full transition-all duration-700 ${color}`}
          style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
      </div>
      <span className="text-xs font-semibold text-slate-600 w-10 text-right">{value}%</span>
    </div>
  )
}

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    Strong:  'bg-emerald-50 text-emerald-700 border-emerald-200',
    Average: 'bg-amber-50 text-amber-700 border-amber-200',
    Weak:    'bg-red-50 text-red-600 border-red-200',
  }
  return (
    <span className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${map[status] ?? map.Average}`}>
      {status}
    </span>
  )
}

function SummaryTab({ result }: { result: TestResult }) {
  const pct = result.percentage
  return (
    <div className="space-y-4">
      {/* Quick stats */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: 'Raw Score',    value: `${result.rawScore}/${result.maxScore}`, color: 'text-sky-600',  border: 'border-sky-100',  bg: 'bg-sky-50' },
          { label: 'Accuracy',     value: `${pct}%`,                               color: pct >= 70 ? 'text-emerald-600' : pct >= 40 ? 'text-amber-600' : 'text-red-500', border: pct >= 70 ? 'border-emerald-100' : pct >= 40 ? 'border-amber-100' : 'border-red-100', bg: pct >= 70 ? 'bg-emerald-50' : pct >= 40 ? 'bg-amber-50' : 'bg-red-50' },
          { label: 'Avg/Question', value: fmt(Math.round(result.avgTimePerQuestion)), color: 'text-sky-600', border: 'border-sky-100', bg: 'bg-sky-50' },
        ].map(({ label, value, color, border, bg }) => (
          <div key={label} className={`rounded-2xl border ${border} ${bg} p-3 text-center shadow-sm`}>
            <p className={`text-base font-bold sm:text-lg ${color}`}>{value}</p>
            <p className="text-xs text-slate-500">{label}</p>
          </div>
        ))}
      </div>
      {/* Score breakdown */}
      <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
        <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-3">Score Breakdown</p>
        <div className="grid grid-cols-3 gap-3">
          {[
            { label: 'Correct',  value: result.correctCount,  color: 'text-emerald-600', bg: 'bg-emerald-50', border: 'border-emerald-100', sub: `+${result.correctCount * 4} pts` },
            { label: 'Wrong',    value: result.incorrectCount, color: 'text-red-500',     bg: 'bg-red-50',     border: 'border-red-100',     sub: `−${result.incorrectCount} pts` },
            { label: 'Skipped',  value: result.skippedCount,  color: 'text-slate-500',   bg: 'bg-slate-50',   border: 'border-slate-100',   sub: '0 pts' },
          ].map(({ label, value, color, bg, border, sub }) => (
            <div key={label} className={`rounded-xl ${bg} border ${border} p-3 text-center`}>
              <p className={`text-2xl font-bold ${color}`}>{value}</p>
              <p className="text-xs text-slate-500 font-medium">{label}</p>
              <p className="text-xs text-slate-400 mt-0.5">{sub}</p>
            </div>
          ))}
        </div>
        <p className="text-xs text-slate-400 mt-3 text-center">+4 correct · −1 wrong · 0 skipped · Max {result.maxScore} pts</p>
      </div>

      {/* Time stats */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: 'Total Time',    value: fmt(result.durationSeconds),                  icon: Clock,       color: 'text-sky-600', bg: 'bg-sky-50' },
          { label: 'Avg / Question',value: fmt(Math.round(result.avgTimePerQuestion)),    icon: Target,      color: 'text-sky-600', bg: 'bg-sky-50' },
          { label: 'Questions',     value: String(result.totalQuestions),                 icon: TrendingUp,  color: 'text-sky-600',   bg: 'bg-sky-50' },
        ].map(({ label, value, icon: Icon, color, bg }) => (
          <div key={label} className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm text-center">
            <div className={`mx-auto mb-2 flex h-9 w-9 items-center justify-center rounded-xl ${bg}`}>
              <Icon size={16} className={color} />
            </div>
            <p className={`text-lg font-bold ${color}`}>{value}</p>
            <p className="text-xs text-slate-400">{label}</p>
          </div>
        ))}
      </div>

      {/* Subject breakdown */}
      <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
        <h3 className="mb-4 text-sm font-semibold text-gray-900">Subject Performance</h3>
        <div className="space-y-4">
          {result.subjectBreakdown.map(s => {
            const sc = SUBJECT_COLORS[s.subject] ?? SUBJECT_COLORS.Physics
            const Icon = SUBJECT_ICONS[s.subject] ?? Zap
            return (
              <div key={s.subject}>
                <div className="flex items-center justify-between mb-1.5">
                  <div className="flex items-center gap-2">
                    <div className={`flex h-6 w-6 items-center justify-center rounded-lg ${sc.bg}`}>
                      <Icon size={13} className={sc.text} />
                    </div>
                    <span className="text-sm font-medium text-gray-700">{s.subject}</span>
                  </div>
                  <div className="flex items-center gap-3 text-xs text-slate-400">
                    <span className="text-emerald-600 font-medium">{s.correct}✓</span>
                    <span className="text-red-500 font-medium">{s.incorrect}✗</span>
                    <span>{s.skipped} skip</span>
                    <span className="font-semibold text-slate-600">{s.score} pts</span>
                  </div>
                </div>
                <AccuracyBar value={s.accuracy}
                  color={s.accuracy >= 70 ? 'bg-emerald-500' : s.accuracy >= 40 ? 'bg-amber-400' : 'bg-red-400'} />
              </div>
            )
          })}
        </div>
      </div>

      {/* Slow questions */}
      {result.slowQuestions.length > 0 && (
        <div className="rounded-2xl border border-amber-100 bg-amber-50 p-5">
          <div className="flex items-center gap-2 mb-3">
            <Clock size={15} className="text-amber-600" />
            <h3 className="text-sm font-semibold text-amber-800">Time Management Alert</h3>
          </div>
          <p className="text-xs text-amber-700 mb-3">These questions took the most time and were still incorrect:</p>
          <div className="space-y-2">
            {result.slowQuestions.map(q => (
              <div key={q.questionId} className="flex items-center justify-between rounded-xl bg-white border border-amber-100 px-3 py-2">
                <span className="text-xs font-medium text-gray-700">Q{q.questionNumber} · {q.chapter}</span>
                <span className="text-xs font-bold text-amber-700">{fmt(q.timeSpentSeconds)}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

function ChaptersTab({ result }: { result: TestResult }) {
  const [selected, setSelected] = useState<ChapterBreakdown | null>(null)

  return (
    <div className="space-y-3">
      <p className="text-xs text-slate-400 px-1">Click a chapter to see its questions</p>
      {result.chapterBreakdown.map(ch => (
        <button key={ch.chapter} onClick={() => setSelected(selected?.chapter === ch.chapter ? null : ch)}
          className={`w-full rounded-2xl border p-4 text-left transition-all duration-200 ${
            selected?.chapter === ch.chapter
              ? 'border-sky-200 bg-sky-50 shadow-sm'
              : 'border-slate-100 bg-white hover:border-slate-200 shadow-sm'
          }`}>
          <div className="flex items-center justify-between mb-2">
            <div>
              <p className="text-sm font-semibold text-gray-800">{ch.chapter}</p>
              <p className="text-xs text-slate-400">{ch.subject} · {ch.total} questions</p>
            </div>
            <StatusBadge status={ch.status} />
          </div>
          <AccuracyBar value={ch.accuracy}
            color={ch.accuracy >= 70 ? 'bg-emerald-500' : ch.accuracy >= 40 ? 'bg-amber-400' : 'bg-red-400'} />
          <div className="mt-2 flex gap-3 text-xs text-slate-400">
            <span className="text-emerald-600">{ch.correct} correct</span>
            <span className="text-red-500">{ch.incorrect} wrong</span>
            <span>{ch.skipped} skipped</span>
          </div>

          {selected?.chapter === ch.chapter && (
            <div className="mt-4 space-y-2 border-t border-sky-100 pt-3">
              {result.questionReviews
                .filter(q => q.chapter === ch.chapter)
                .map(q => (
                  <div key={q.questionId} className={`rounded-xl border px-3 py-2.5 text-xs ${
                    q.isCorrect ? 'bg-emerald-50 border-emerald-100'
                    : q.wasSkipped ? 'bg-slate-50 border-slate-100'
                    : 'bg-red-50 border-red-100'
                  }`}>
                    <div className="flex items-center gap-2 mb-1">
                      {q.isCorrect ? <CheckCircle size={12} className="text-emerald-600 shrink-0" />
                        : q.wasSkipped ? <MinusCircle size={12} className="text-slate-400 shrink-0" />
                        : <XCircle size={12} className="text-red-500 shrink-0" />}
                      <span className="font-medium text-gray-700">Q{q.questionNumber}. {q.text.slice(0, 80)}{q.text.length > 80 ? '…' : ''}</span>
                    </div>
                    <div className="flex items-center gap-3 ml-5 text-slate-400">
                      <span>{fmt(q.timeSpentSeconds)}</span>
                      {!q.isCorrect && !q.wasSkipped && (
                        <span className="text-red-500">Your: {['A','B','C','D'][q.givenAnswer!]} · Correct: {['A','B','C','D'][q.correctOption]}</span>
                      )}
                    </div>
                  </div>
                ))}
            </div>
          )}
        </button>
      ))}
    </div>
  )
}

function ReviewTab({ result }: { result: TestResult }) {
  const [filter, setFilter] = useState<'all' | 'wrong' | 'skipped'>('all')

  const filtered = result.questionReviews.filter(q => {
    if (filter === 'wrong') return !q.isCorrect && !q.wasSkipped
    if (filter === 'skipped') return q.wasSkipped
    return true
  })

  return (
    <div className="space-y-4">
      {/* Filter tabs */}
      <div className="flex gap-2 p-1 rounded-xl bg-slate-100 w-fit">
        {([['all', 'All'], ['wrong', 'Wrong'], ['skipped', 'Skipped']] as const).map(([val, label]) => (
          <button key={val} onClick={() => setFilter(val)}
            className={`rounded-lg px-4 py-1.5 text-xs font-semibold transition-all ${
              filter === val ? 'bg-white text-gray-800 shadow-sm' : 'text-slate-500 hover:text-gray-700'
            }`}>
            {label}
          </button>
        ))}
      </div>

      {filtered.map(q => (
        <div key={q.questionId}
          className={`rounded-2xl border bg-white shadow-sm overflow-hidden ${
            q.isCorrect ? 'border-emerald-100' : q.wasSkipped ? 'border-slate-100' : 'border-red-100'
          }`}>
          {/* Header */}
          <div className={`flex items-center justify-between px-5 py-3 border-b ${
            q.isCorrect ? 'bg-emerald-50/60 border-emerald-50'
            : q.wasSkipped ? 'bg-slate-50 border-slate-50'
            : 'bg-red-50/60 border-red-50'
          }`}>
            <div className="flex items-center gap-2">
              {q.isCorrect ? <CheckCircle size={14} className="text-emerald-600" />
                : q.wasSkipped ? <MinusCircle size={14} className="text-slate-400" />
                : <XCircle size={14} className="text-red-500" />}
              <span className="text-xs font-semibold text-gray-700">Q{q.questionNumber}</span>
              <span className="rounded-full bg-white border border-slate-200 px-2 py-0.5 text-xs text-slate-500">{q.chapter}</span>
              {q.wasMarkedForReview && (
                <span className="rounded-full bg-purple-100 border border-purple-200 px-2 py-0.5 text-xs text-sky-700">📌 Marked</span>
              )}
            </div>
            <span className="text-xs text-slate-400">{fmt(q.timeSpentSeconds)}</span>
          </div>

          <div className="p-5">
            <p className="text-sm font-medium text-gray-800 mb-4 leading-relaxed">{q.text}</p>
            <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
              {q.options.map((opt, oi) => (
                <div key={oi} className={`flex items-center gap-2 rounded-xl px-3 py-2 text-xs border ${
                  oi === q.correctOption
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800 font-medium'
                    : oi === q.givenAnswer && !q.isCorrect
                    ? 'bg-red-50 border-red-200 text-red-700'
                    : 'bg-slate-50 border-slate-100 text-slate-500'
                }`}>
                  <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md text-xs font-bold ${
                    oi === q.correctOption ? 'bg-emerald-200 text-emerald-800'
                    : oi === q.givenAnswer && !q.isCorrect ? 'bg-red-200 text-red-700'
                    : 'bg-slate-200 text-slate-500'
                  }`}>{['A','B','C','D'][oi]}</span>
                  <span className="flex-1">{opt}</span>
                  {oi === q.correctOption && <CheckCircle size={11} className="text-emerald-600 shrink-0" />}
                  {oi === q.givenAnswer && !q.isCorrect && <XCircle size={11} className="text-red-500 shrink-0" />}
                </div>
              ))}
            </div>
            {(!q.isCorrect && !q.wasSkipped) && (
              <div className="mt-3 rounded-xl border border-red-100 bg-red-50 px-4 py-3">
                <p className="text-xs font-semibold text-red-700 mb-1 flex items-center gap-1">
                  <XCircle size={11} /> Why this was wrong
                </p>
                {q.givenAnswer != null && (
                  <div className="flex gap-2 text-xs text-red-600 mb-2">
                    <span>Your answer: <span className="font-bold">{['A','B','C','D'][q.givenAnswer]}. {q.options[q.givenAnswer]}</span></span>
                  </div>
                )}
                <div className="flex gap-2 text-xs text-emerald-700 mb-2">
                  <span>Correct answer: <span className="font-bold">{['A','B','C','D'][q.correctOption]}. {q.options[q.correctOption]}</span></span>
                </div>
                {q.explanation
                  ? <p className="text-xs text-red-700 leading-relaxed border-t border-red-100 pt-2 mt-1">{q.explanation}</p>
                  : <p className="text-xs text-red-400 italic border-t border-red-100 pt-2 mt-1">No explanation available for this question.</p>
                }
              </div>
            )}
            {q.isCorrect && q.explanation && (
              <div className="mt-3 flex gap-2.5 rounded-xl bg-sky-50 border border-sky-100 px-4 py-3">
                <span className="text-base shrink-0">💡</span>
                <p className="text-xs text-sky-800 leading-relaxed">{q.explanation}</p>
              </div>
            )}
          </div>
        </div>
      ))}

      {filtered.length === 0 && (
        <div className="flex flex-col items-center justify-center py-12 text-sky-100/70">
          <CheckCircle size={32} className="mb-2 text-emerald-300" />
          <p className="text-sm">No questions in this category</p>
        </div>
      )}
    </div>
  )
}

function FeedbackTab({ attemptId }: { attemptId: string }) {
  const { data: feedback, isLoading, isError } = useQuery({
    queryKey: ['feedback', attemptId],
    queryFn: () => feedbackApi.getTestFeedback(attemptId).then(r => r.data),
  })

  if (isLoading) return (
    <div className="flex flex-col items-center justify-center py-16 gap-3">
      <div className="relative flex h-14 w-14 items-center justify-center">
        <div className="absolute inset-0 animate-ping rounded-full bg-sky-100" />
        <div className="relative flex h-14 w-14 items-center justify-center rounded-full bg-sky-600">
          <Sparkles size={22} className="text-white" />
        </div>
      </div>
      <p className="text-sm font-medium text-gray-700">AI is analyzing your performance…</p>
      <p className="text-xs text-slate-400">This may take 30–60 seconds</p>
    </div>
  )

  if (isError || !feedback) return (
    <div className="flex flex-col items-center justify-center py-12 gap-2 text-slate-400">
      <AlertCircle size={28} className="text-red-300" />
      <p className="text-sm">Could not load AI feedback. Make sure the AI service is running.</p>
    </div>
  )

  const trend = feedback.trendVsLast as number | null

  return (
    <div className="space-y-4">
      {/* Motivational banner */}
      {feedback.motivationalNote && (
        <div className="rounded-2xl bg-gradient-to-r from-sky-600 to-indigo-600 px-5 py-4 flex items-center gap-3">
          <span className="text-2xl">🎯</span>
          <p className="text-sm font-semibold text-white leading-snug">{feedback.motivationalNote}</p>
        </div>
      )}

      {/* Summary + trend */}
      <div className="rounded-2xl border border-sky-100 bg-sky-50 p-5">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-sky-600">
              <Sparkles size={14} className="text-white" />
            </div>
            <h3 className="text-sm font-semibold text-sky-900">AI Performance Summary</h3>
          </div>
          {trend !== null && trend !== undefined && (
            <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${
              trend > 0 ? 'bg-emerald-100 text-emerald-700' : trend < 0 ? 'bg-red-100 text-red-600' : 'bg-slate-100 text-slate-600'
            }`}>
              {trend > 0 ? `+${trend}%` : `${trend}%`} vs last test
            </span>
          )}
        </div>
        <p className="text-sm text-sky-800 leading-relaxed">{feedback.summary}</p>
      </div>

      {/* Time management insight */}
      {feedback.timeManagementInsight && (
        <div className="rounded-2xl border border-amber-100 bg-amber-50 p-4 flex items-start gap-3">
          <Clock size={16} className="text-amber-600 shrink-0 mt-0.5" />
          <div>
            <p className="text-xs font-semibold text-amber-800 mb-0.5">Time Management</p>
            <p className="text-xs text-amber-700 leading-relaxed">{feedback.timeManagementInsight}</p>
          </div>
        </div>
      )}

      {/* Strengths & Weaknesses */}
      <div className="grid grid-cols-2 gap-3">
        {feedback.strengths?.length > 0 && (
          <div className="rounded-2xl border border-emerald-100 bg-emerald-50 p-4">
            <p className="text-xs font-semibold text-emerald-700 mb-2 flex items-center gap-1">
              <CheckCircle size={12} /> Strengths
            </p>
            <ul className="space-y-1.5">
              {feedback.strengths.map((s: string, i: number) => (
                <li key={i} className="text-xs text-emerald-800 flex items-start gap-1.5"><span className="mt-0.5 shrink-0">✓</span>{s}</li>
              ))}
            </ul>
          </div>
        )}
        {feedback.weaknesses?.length > 0 && (
          <div className="rounded-2xl border border-red-100 bg-red-50 p-4">
            <p className="text-xs font-semibold text-red-600 mb-2 flex items-center gap-1">
              <XCircle size={12} /> Needs Work
            </p>
            <ul className="space-y-1.5">
              {feedback.weaknesses.map((w: string, i: number) => (
                <li key={i} className="text-xs text-red-700 flex items-start gap-1.5"><span className="mt-0.5 shrink-0">✗</span>{w}</li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* Improvement Plan */}
      {feedback.recommendations?.length > 0 && (
        <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
          <h3 className="text-sm font-semibold text-gray-900 mb-4">Your Improvement Plan</h3>
          <div className="space-y-3">
            {feedback.recommendations.map((rec: any, i: number) => (
              <div key={i} className="flex gap-3 rounded-xl border border-slate-100 bg-slate-50 p-3.5">
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-sky-600 text-xs font-bold text-white">
                  {rec.priority}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-gray-800">{rec.topic}</p>
                  <p className="text-xs text-slate-600 mt-0.5">{rec.action}</p>
                  {rec.why && <p className="text-xs text-slate-400 mt-1 italic">{rec.why}</p>}
                  {rec.estimatedTime && (
                    <span className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-sky-50 border border-sky-100 px-2 py-0.5 text-xs text-sky-600">
                      <Clock size={10} /> {rec.estimatedTime}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Study Schedule */}
      {feedback.studySchedule?.length > 0 && (
        <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
          <h3 className="text-sm font-semibold text-gray-900 mb-4">📅 3-Day Study Plan</h3>
          <div className="space-y-2">
            {feedback.studySchedule.map((d: any, i: number) => (
              <div key={i} className="flex items-start gap-3 rounded-xl bg-slate-50 border border-slate-100 px-4 py-3">
                <span className="flex h-7 w-14 shrink-0 items-center justify-center rounded-lg bg-sky-600 text-xs font-bold text-white">{d.day}</span>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold text-gray-800">{d.focus}</p>
                  <p className="text-xs text-slate-500 mt-0.5">{d.task}</p>
                </div>
                <span className="shrink-0 rounded-full bg-amber-50 border border-amber-100 px-2 py-0.5 text-xs text-amber-600 font-medium">{d.duration}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Next test suggestion */}
      {feedback.nextTestSuggestion && (
        <div className="rounded-2xl border border-sky-100 bg-sky-50 p-4 flex items-start gap-3">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-sky-700">
            <Target size={15} className="text-white" />
          </div>
          <div>
            <p className="text-xs font-semibold text-sky-800 mb-0.5">Recommended Next Test</p>
            <p className="text-sm text-sky-700">{feedback.nextTestSuggestion}</p>
          </div>
        </div>
      )}
    </div>
  )
}

function SuggestionsTab({ attemptId }: { attemptId: string }) {
  const navigate = useNavigate()
  const [expanded, setExpanded] = useState<number | null>(0)

  const { data: feedback, isLoading, isError } = useQuery({
    queryKey: ['feedback', attemptId],
    queryFn: () => feedbackApi.getTestFeedback(attemptId).then(r => r.data),
  })

  if (isLoading) return (
    <div className="flex flex-col items-center justify-center py-16 gap-3">
      <div className="relative flex h-14 w-14 items-center justify-center">
        <div className="absolute inset-0 animate-ping rounded-full bg-sky-100" />
        <div className="relative flex h-14 w-14 items-center justify-center rounded-full bg-sky-600">
          <Lightbulb size={22} className="text-white" />
        </div>
      </div>
      <p className="text-sm font-medium text-gray-700">Analyzing your weak points…</p>
    </div>
  )

  if (isError || !feedback) return (
    <div className="flex flex-col items-center justify-center py-12 gap-2 text-slate-400">
      <AlertCircle size={28} className="text-red-300" />
      <p className="text-sm">Could not load suggestions. Make sure the AI service is running.</p>
    </div>
  )

  const weakPoints: any[] = feedback.weakPointDetails ?? []
  const chapterBreakdown: any[] = feedback.chapterBreakdown ?? []

  // Merge accuracy from chapterBreakdown into weakPoints
  const enriched = weakPoints.map((wp: any) => ({
    ...wp,
    accuracy: chapterBreakdown.find((c: any) => c.chapter === wp.chapter)?.accuracy ?? 0,
  }))

  if (enriched.length === 0) return (
    <div className="flex flex-col items-center justify-center py-16 gap-3 text-slate-400">
      <CheckCircle size={36} className="text-emerald-300" />
      <p className="text-sm font-medium text-gray-600">No weak points detected!</p>
      <p className="text-xs">You performed well across all chapters.</p>
    </div>
  )

  const SUBJECT_COLORS: Record<string, { badge: string; bar: string }> = {
    Physics:   { badge: 'bg-sky-100 text-sky-700',   bar: 'bg-sky-500' },
    Chemistry: { badge: 'bg-emerald-100 text-emerald-700', bar: 'bg-emerald-500' },
    Biology:   { badge: 'bg-rose-100 text-rose-700',   bar: 'bg-rose-500' },
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="rounded-2xl border border-amber-100 bg-gradient-to-br from-amber-50 to-orange-50 p-4 flex items-start gap-3">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-500">
          <Lightbulb size={15} className="text-white" />
        </div>
        <div>
          <p className="text-sm font-semibold text-amber-900">Weak Points & Improvement Plan</p>
          <p className="text-xs text-amber-700 mt-0.5">
            {enriched.length} chapter{enriched.length > 1 ? 's' : ''} need attention. Click each to see how to improve.
          </p>
        </div>
      </div>

      {/* Weak point cards */}
      {enriched.map((wp: any, i: number) => {
        const sc = SUBJECT_COLORS[wp.subject] ?? SUBJECT_COLORS.Biology
        const isOpen = expanded === i
        const acc = wp.accuracy as number
        return (
          <div key={i} className="rounded-2xl border border-slate-100 bg-white shadow-sm overflow-hidden">
            {/* Card header */}
            <button
              onClick={() => setExpanded(isOpen ? null : i)}
              className="w-full flex items-center gap-3 px-5 py-4 text-left hover:bg-slate-50 transition-colors"
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-red-50 border border-red-100">
                <span className="text-sm font-bold text-red-500">{acc}%</span>
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <p className="text-sm font-semibold text-gray-800">{wp.chapter}</p>
                  <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${sc.badge}`}>{wp.subject}</span>
                  {wp.confidenceScore !== undefined && (
                    <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                      wp.confidenceScore < 30 ? 'bg-red-100 text-red-600' : wp.confidenceScore < 60 ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700'
                    }`}>Confidence: {wp.confidenceScore}%</span>
                  )}
                </div>
                <p className="text-xs text-slate-500 mt-0.5 truncate">{wp.rootCause}</p>
              </div>
              {isOpen ? <ChevronUp size={15} className="text-slate-400 shrink-0" /> : <ChevronDown size={15} className="text-slate-400 shrink-0" />}
            </button>

            {/* Accuracy bar */}
            <div className="px-5 pb-1">
              <div className="h-1 rounded-full bg-slate-100 overflow-hidden">
                <div className={`h-full rounded-full ${sc.bar} transition-all duration-700`}
                  style={{ width: `${acc}%` }} />
              </div>
            </div>

            {/* Expanded content */}
            {isOpen && (
              <div className="px-5 pb-5 pt-3 border-t border-slate-50 space-y-4">
                {/* Root cause */}
                <div className="rounded-xl bg-red-50 border border-red-100 px-4 py-3">
                  <p className="text-xs font-semibold text-red-700 mb-1">Why you're struggling</p>
                  <p className="text-xs text-red-600 leading-relaxed">{wp.rootCause}</p>
                </div>

                {/* Common mistake */}
                {wp.commonMistake && (
                  <div className="rounded-xl bg-amber-50 border border-amber-100 px-4 py-3">
                    <p className="text-xs font-semibold text-amber-700 mb-1">⚠️ Common mistake</p>
                    <p className="text-xs text-amber-700 leading-relaxed">{wp.commonMistake}</p>
                  </div>
                )}

                {/* Steps */}
                {wp.steps?.length > 0 && (
                  <div>
                    <p className="text-xs font-semibold text-gray-700 mb-2 flex items-center gap-1.5">
                      <ArrowRight size={12} className="text-sky-500" /> How to improve
                    </p>
                    <ol className="space-y-2">
                      {wp.steps.map((step: string, si: number) => (
                        <li key={si} className="flex items-start gap-2.5">
                          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-sky-600 text-xs font-bold text-white mt-0.5">
                            {si + 1}
                          </span>
                          <span className="text-xs text-gray-700 leading-relaxed">{step}</span>
                        </li>
                      ))}
                    </ol>
                  </div>
                )}

                {/* Resources + time */}
                <div className="flex items-center justify-between flex-wrap gap-2">
                  {wp.resources && (
                    <div className="flex items-center gap-1.5 rounded-lg bg-slate-50 border border-slate-100 px-3 py-1.5">
                      <BookMarked size={11} className="text-slate-500" />
                      <span className="text-xs text-slate-600">{wp.resources}</span>
                    </div>
                  )}
                  {wp.estimatedTime && (
                    <div className="flex items-center gap-1.5 rounded-lg bg-sky-50 border border-sky-100 px-3 py-1.5">
                      <Clock size={11} className="text-sky-500" />
                      <span className="text-xs text-sky-600 font-medium">{wp.estimatedTime}</span>
                    </div>
                  )}
                </div>

                {/* Practice CTA */}
                <button
                  onClick={() => navigate('/student/tests-module', {
                    state: { aiats: { subject: wp.subject, chapter: wp.chapter } }
                  })}
                  className="w-full flex items-center justify-center gap-2 rounded-xl bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-sky-700 transition-colors"
                >
                  <Zap size={13} /> Practice {wp.chapter} Now
                </button>
              </div>
            )}
          </div>
        )
      })}

      {/* Overall tip */}
      {feedback.nextTestSuggestion && (
        <div className="rounded-2xl border border-sky-100 bg-sky-50 p-4 flex items-start gap-3">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-sky-700">
            <Target size={15} className="text-white" />
          </div>
          <div>
            <p className="text-xs font-semibold text-sky-800 mb-0.5">Recommended Next Step</p>
            <p className="text-sm text-sky-700">{feedback.nextTestSuggestion}</p>
          </div>
        </div>
      )}
    </div>
  )
}

export default function TestResult() {
  const navigate = useNavigate()
  const { state } = useLocation() as { state: { result: TestResult } }
  const [activeTab, setActiveTab] = useState<Tab>('summary')

  if (!state?.result) { navigate('/student/tests'); return null }

  const { result } = state

  const TABS: { id: Tab; label: string; icon: React.ElementType }[] = [
    { id: 'summary',     label: 'Summary',     icon: TrendingUp },
    { id: 'chapters',   label: 'Chapters',    icon: BookOpen },
    { id: 'review',     label: 'Review',      icon: CheckCircle },
    { id: 'suggestions',label: 'Suggestions', icon: Lightbulb },
    { id: 'feedback',   label: 'AI Feedback', icon: Sparkles },
  ]

  const pct = result.percentage
  const grade = pct >= 80 ? 'Excellent' : pct >= 60 ? 'Good' : pct >= 40 ? 'Average' : 'Needs Work'
  const gradeEmoji = pct >= 80 ? '🏆' : pct >= 60 ? '👍' : pct >= 40 ? '📈' : '💪'
  const circumference = 2 * Math.PI * 38
  const strokeOffset = circumference * (1 - Math.max(0, result.rawScore) / result.maxScore)

  return (
    <div className="min-h-full bg-slate-50">
      {/* Hero */}
      <div className="relative overflow-hidden bg-gradient-to-br from-sky-700 via-sky-600 to-sky-500 px-5 pt-6 pb-6 text-white sm:px-8 sm:pt-8">
        <div className="pointer-events-none absolute -top-16 -right-16 h-64 w-64 rounded-full bg-white/10 blur-3xl" />
        <div className="pointer-events-none absolute bottom-0 left-1/3 h-32 w-32 rounded-full bg-sky-400/20 blur-2xl" />

        <div className="relative flex items-center justify-between gap-4">
          {/* Left: label + title + grade row */}
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 mb-1">
              <span className="rounded-full bg-white/15 border border-white/20 px-2.5 py-0.5 text-xs font-semibold text-sky-100">
                Test Complete
              </span>
              <span className="rounded-full bg-white/15 border border-white/20 px-2.5 py-0.5 text-xs font-bold text-white">
                {gradeEmoji} {grade}
              </span>
            </div>
            <h1 className="text-xl font-extrabold text-white leading-tight sm:text-2xl truncate">
              {result.testTitle}
            </h1>
            <p className="mt-1 text-sm text-sky-200">
              {result.totalQuestions} questions · {fmt(result.durationSeconds)}
            </p>

            {/* Stats row */}
            <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2">
              {[
                { label: 'Correct', value: result.correctCount,   color: 'text-emerald-300' },
                { label: 'Wrong',   value: result.incorrectCount,  color: 'text-red-300' },
                { label: 'Skipped', value: result.skippedCount,    color: 'text-sky-100/80' },
                { label: 'Avg/Q',   value: fmt(Math.round(result.avgTimePerQuestion)), color: 'text-sky-100/80' },
              ].map(({ label, value, color }) => (
                <div key={label}>
                  <p className={`text-base font-bold ${color}`}>{value}</p>
                  <p className="text-xs text-sky-100/60">{label}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Right: score ring — frosted glass style matching dashboard */}
          <div className="shrink-0 flex flex-col items-center gap-2">
            <div className="relative flex h-28 w-28 items-center justify-center sm:h-32 sm:w-32">
              <div className="absolute inset-0 rounded-full bg-white/10 blur-md" />
              <svg className="absolute inset-0 -rotate-90" viewBox="0 0 100 100">
                <circle cx="50" cy="50" r="38" fill="none" stroke="rgba(255,255,255,0.15)" strokeWidth="8" />
                <circle cx="50" cy="50" r="38" fill="none"
                  stroke="white"
                  strokeOpacity={pct >= 60 ? 1 : pct >= 40 ? 0.75 : 0.5}
                  strokeWidth="8"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeOffset}
                  strokeLinecap="round"
                  style={{ transition: 'stroke-dashoffset 1.2s ease' }} />
              </svg>
              <div className="relative flex h-[78px] w-[78px] sm:h-[88px] sm:w-[88px] flex-col items-center justify-center rounded-full bg-white/15 backdrop-blur-sm border border-white/20">
                <p className="text-2xl font-black text-white sm:text-3xl leading-none">{result.rawScore}</p>
                <p className="text-[10px] text-sky-200 mt-0.5">/ {result.maxScore}</p>
              </div>
            </div>
            <p className="text-xs font-semibold text-sky-200">{pct}% accuracy</p>
          </div>
        </div>
      </div>

      {/* Tab bar */}
      <div className="sticky top-0 z-10 border-b border-slate-100 bg-white/95 backdrop-blur-sm shadow-sm">
        <div className="mx-auto max-w-3xl flex overflow-x-auto px-4 sm:px-8">
          {TABS.map(t => (
            <button key={t.id} onClick={() => setActiveTab(t.id)}
              className={`flex items-center gap-1.5 whitespace-nowrap px-4 py-3.5 text-xs font-semibold border-b-2 transition-colors ${
                activeTab === t.id
                  ? 'border-sky-600 text-sky-600'
                  : 'border-transparent text-slate-500 hover:text-gray-700'
              }`}>
              <t.icon size={13} />
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <div className="p-4 sm:p-6">
        <div className="mx-auto max-w-3xl">
          {activeTab === 'summary'     && <SummaryTab result={result} />}
          {activeTab === 'chapters'    && <ChaptersTab result={result} />}
          {activeTab === 'review'      && <ReviewTab result={result} />}
          {activeTab === 'suggestions' && <SuggestionsTab attemptId={result.attemptId} />}
          {activeTab === 'feedback'    && <FeedbackTab attemptId={result.attemptId} />}

          {/* Actions */}
          <div className="mt-6 flex flex-wrap gap-3 pb-6">
            <button onClick={() => navigate('/student/tests-module')}
              className="flex items-center gap-2 rounded-xl bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-sky-700 transition-colors">
              <RotateCcw size={14} /> New Test
            </button>
            <button onClick={() => navigate('/student/mistakes')}
              className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-medium text-slate-600 shadow-sm hover:bg-slate-50 transition-colors">
              <BookOpen size={14} /> Mistakes
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
