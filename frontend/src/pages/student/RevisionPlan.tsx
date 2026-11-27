import { analyticsApi } from '@/api/tests'
import type { RevisionTask } from '@/types'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  Atom, BookOpen, Brain, CheckCircle, Clock, Dna,
  Flame, Pencil, Sparkles, Star, Target, TrendingUp, Zap
} from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'

const SUBJECT_ICONS: Record<string, React.ElementType> = { Physics: Zap, Chemistry: Atom, Biology: Dna }
const SUBJECT_COLORS: Record<string, { text: string; bg: string; border: string; active: string }> = {
  Physics:   { text: 'text-sky-600',     bg: 'bg-sky-50',     border: 'border-sky-100',     active: 'bg-sky-600' },
  Chemistry: { text: 'text-emerald-600', bg: 'bg-emerald-50', border: 'border-emerald-100', active: 'bg-emerald-600' },
  Biology:   { text: 'text-rose-600',    bg: 'bg-rose-50',    border: 'border-rose-100',    active: 'bg-rose-600' },
}
const PRIORITY_STYLE: Record<string, string> = {
  High:   'bg-red-50 text-red-600 border-red-200',
  Medium: 'bg-amber-50 text-amber-600 border-amber-200',
  Low:    'bg-emerald-50 text-emerald-600 border-emerald-200',
}
const DIFF_STYLE: Record<string, { badge: string; label: string }> = {
  Easy:   { badge: 'bg-emerald-100 text-emerald-700', label: 'Easy — build confidence' },
  Medium: { badge: 'bg-amber-100 text-amber-700',     label: 'Medium — standard NEET' },
  Hard:   { badge: 'bg-red-100 text-red-700',         label: 'Hard — push your limits' },
}
const HEATMAP_COLOR = (count: number) =>
  count === 0 ? 'bg-slate-100' : count === 1 ? 'bg-sky-200' : count <= 3 ? 'bg-sky-400' : 'bg-sky-600'

// Confidence modal
function ConfidenceModal({ task, onClose, onSubmit }: {
  task: RevisionTask
  onClose: () => void
  onSubmit: (rating: number, note: string) => void
}) {
  const [rating, setRating] = useState(task.confidenceRating || 3)
  const [note, setNote] = useState(task.note || '')

  const labels = ['', 'Very Hard', 'Hard', 'Okay', 'Good', 'Easy']
  const colors = ['', 'text-red-500', 'text-orange-500', 'text-amber-500', 'text-emerald-500', 'text-green-600']

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 px-4 pb-4 sm:pb-0">
      <div className="w-full max-w-sm rounded-2xl bg-white shadow-xl p-5">
        <p className="text-sm font-bold text-gray-800 mb-1">How was this chapter?</p>
        <p className="text-xs text-slate-400 mb-4">{task.chapter} · {task.subject}</p>

        <div className="flex justify-between mb-2">
          {[1, 2, 3, 4, 5].map(n => (
            <button key={n} onClick={() => setRating(n)}
              className={`flex flex-col items-center gap-1 rounded-xl px-3 py-2 transition-all ${rating === n ? 'bg-sky-50 ring-2 ring-sky-400' : 'hover:bg-slate-50'}`}>
              <Star size={20} className={rating >= n ? colors[n] : 'text-slate-200'} fill={rating >= n ? 'currentColor' : 'none'} />
              <span className="text-xs text-slate-500">{n}</span>
            </button>
          ))}
        </div>
        <p className={`text-center text-xs font-semibold mb-4 ${colors[rating]}`}>{labels[rating]}</p>

        <textarea
          value={note}
          onChange={e => setNote(e.target.value)}
          placeholder="Add a note (optional)..."
          rows={2}
          className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-gray-700 resize-none focus:outline-none focus:ring-2 focus:ring-sky-300 mb-4"
        />

        <div className="flex gap-2">
          <button onClick={onClose}
            className="flex-1 rounded-xl border border-slate-200 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50">
            Cancel
          </button>
          <button onClick={() => onSubmit(rating, note)}
            className="flex-1 rounded-xl bg-sky-600 py-2 text-xs font-semibold text-white hover:bg-sky-700">
            Mark Reviewed
          </button>
        </div>
      </div>
    </div>
  )
}

function TaskCard({ task, onRevise }: { task: RevisionTask; onRevise: (t: RevisionTask) => void }) {
  const sc = SUBJECT_COLORS[task.subject] ?? SUBJECT_COLORS.Biology
  const Icon = SUBJECT_ICONS[task.subject] ?? BookOpen
  const isOverdue = task.reason.startsWith('Overdue')

  return (
    <div className={`rounded-2xl border bg-white shadow-sm overflow-hidden ${isOverdue ? 'border-red-100' : 'border-slate-100'}`}>
      {isOverdue && <div className="h-0.5 w-full bg-red-400" />}
      <div className="p-4">
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className={`shrink-0 flex h-8 w-8 items-center justify-center rounded-xl ${sc.bg}`}>
              <Icon size={15} className={sc.text} />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-gray-800 truncate">{task.chapter}</p>
              <p className="text-xs text-slate-400">{task.subject}</p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <span className={`rounded-full border px-2 py-0.5 text-xs font-semibold ${PRIORITY_STYLE[task.priority]}`}>
              {task.priority}
            </span>
          </div>
        </div>

        {/* Confidence stars */}
        {task.confidenceRating > 0 && (
          <div className="flex items-center gap-1 mb-2">
            {[1,2,3,4,5].map(n => (
              <Star key={n} size={11} className={n <= task.confidenceRating ? 'text-amber-400' : 'text-slate-200'} fill={n <= task.confidenceRating ? 'currentColor' : 'none'} />
            ))}
            <span className="text-xs text-slate-400 ml-1">last confidence</span>
          </div>
        )}

        {/* Note */}
        {task.note && (
          <div className="flex items-start gap-1.5 mb-2 rounded-lg bg-amber-50 px-2.5 py-1.5">
            <Pencil size={10} className="text-amber-500 mt-0.5 shrink-0" />
            <p className="text-xs text-amber-700 line-clamp-2">{task.note}</p>
          </div>
        )}

        <div className="flex items-center gap-3 mb-3">
          <div className="flex-1 h-1.5 rounded-full bg-slate-100 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-700 ${task.accuracy >= 70 ? 'bg-emerald-500' : task.accuracy >= 40 ? 'bg-amber-400' : 'bg-red-400'}`}
              style={{ width: `${task.accuracy}%` }}
            />
          </div>
          <span className={`text-xs font-bold w-10 text-right ${task.accuracy >= 70 ? 'text-emerald-600' : task.accuracy >= 40 ? 'text-amber-600' : 'text-red-500'}`}>
            {task.accuracy}%
          </span>
        </div>

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-xs text-slate-400">
            <Clock size={11} />
            <span className={isOverdue ? 'text-red-500 font-medium' : ''}>{task.reason}</span>
            <span>·</span>
            <span>{task.suggestedQuestions} Qs</span>
            <span>·</span>
            <span>every {task.reviewIntervalDays}d</span>
          </div>
          <button
            onClick={() => onRevise(task)}
            className="flex items-center gap-1.5 rounded-xl bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-700 transition-colors"
          >
            <Zap size={11} /> Revise
          </button>
        </div>
      </div>
    </div>
  )
}

type Tab = 'today' | 'upcoming' | 'mastered'

export default function RevisionPlan() {
  const navigate = useNavigate()
  const qc = useQueryClient()
  const [tab, setTab] = useState<Tab>('today')
  const [reviewTask, setReviewTask] = useState<RevisionTask | null>(null)

  const { data: plan, isLoading } = useQuery({
    queryKey: ['revision-plan'],
    queryFn: () => analyticsApi.revisionPlan().then(r => r.data),
  })

  const reviewMutation = useMutation({
    mutationFn: (payload: { chapter: string; subject: number; confidenceRating: number; note?: string }) =>
      analyticsApi.markReviewed(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['revision-plan'] })
      setReviewTask(null)
    },
  })

  const handleRevise = (task: RevisionTask) => {
    setReviewTask(task)
  }

  const handleConfidenceSubmit = (rating: number, note: string) => {
    if (!reviewTask) return
    const subjectIndex = ['Physics', 'Chemistry', 'Biology'].indexOf(reviewTask.subject)
    reviewMutation.mutate({ chapter: reviewTask.chapter, subject: subjectIndex, confidenceRating: rating, note })
    navigate('/student/tests-module', {
      state: { aiats: { subject: subjectIndex, chapter: reviewTask.chapter } },
    })
  }

  const diff = DIFF_STYLE[plan?.adaptiveDifficulty ?? 'Medium']

  // Heatmap: group into weeks
  const heatmapWeeks: { date: string; count: number }[][] = []
  if (plan?.studyHeatmap) {
    for (let i = 0; i < plan.studyHeatmap.length; i += 7) {
      heatmapWeeks.push(plan.studyHeatmap.slice(i, i + 7))
    }
  }

  return (
    <div className="min-h-full bg-slate-50">
      {reviewTask && (
        <ConfidenceModal
          task={reviewTask}
          onClose={() => setReviewTask(null)}
          onSubmit={handleConfidenceSubmit}
        />
      )}

      {/* Hero */}
      <div className="relative overflow-hidden bg-gradient-to-br from-sky-700 via-sky-600 to-sky-500 px-5 pt-6 pb-16 sm:px-8 sm:pt-8">
        <div className="pointer-events-none absolute -top-16 -right-16 h-64 w-64 rounded-full bg-white/10 blur-3xl" />
        <div className="relative flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-sky-100/80 uppercase tracking-wide">Spaced Repetition</p>
            <h1 className="mt-1 text-2xl font-bold text-white sm:text-3xl">Revision Plan</h1>
            <p className="mt-1.5 text-sm text-sky-100/70">SM-2 algorithm · Adaptive difficulty</p>
          </div>
          {plan && plan.studyStreakDays > 0 && (
            <div className="shrink-0 flex flex-col items-center gap-1">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white/15 border border-white/20">
                <div className="text-center">
                  <Flame size={18} className="text-orange-300 mx-auto" />
                  <p className="text-lg font-black text-white leading-none">{plan.studyStreakDays}</p>
                </div>
              </div>
              <p className="text-xs text-sky-100/70">day streak</p>
            </div>
          )}
        </div>

        <div className="relative mt-5 flex gap-5">
          {[
            { label: 'Due Today',  value: plan?.todayTaskCount ?? 0 },
            { label: 'Overdue',    value: plan?.overdueTasks ?? 0 },
            { label: 'Accuracy',   value: `${plan?.rollingAccuracy ?? 0}%` },
          ].map(({ label, value }) => (
            <div key={label} className="text-center">
              <p className="text-lg font-bold text-white">{value}</p>
              <p className="text-xs text-sky-100/70">{label}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="relative z-10 -mt-4 px-4 sm:px-8 space-y-3">
        {/* Adaptive difficulty */}
        <div className="rounded-2xl bg-white border border-slate-100 shadow-sm px-4 py-3 flex items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-600">
            <Brain size={16} className="text-white" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold text-gray-800">Adaptive Difficulty</p>
            <p className="text-xs text-slate-500">{diff?.label ?? 'Calibrating…'}</p>
          </div>
          {plan && (
            <span className={`rounded-full px-3 py-1 text-xs font-bold ${diff?.badge}`}>
              {plan.adaptiveDifficulty}
            </span>
          )}
        </div>

        {/* Weekly goal */}
        {plan && (
          <div className="rounded-2xl bg-white border border-slate-100 shadow-sm px-4 py-3">
            <div className="flex items-center justify-between mb-2">
              <p className="text-xs font-semibold text-gray-800">Weekly Goal</p>
              <span className="text-xs font-bold text-sky-600">{plan.weeklyCompleted}/{plan.weeklyGoal} chapters</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
              <div className="h-full rounded-full bg-sky-500 transition-all duration-500"
                style={{ width: `${Math.min((plan.weeklyCompleted / plan.weeklyGoal) * 100, 100)}%` }} />
            </div>
          </div>
        )}

        {/* Per-subject streaks */}
        {plan?.subjectStreaks && (
          <div className="rounded-2xl bg-white border border-slate-100 shadow-sm px-4 py-3">
            <p className="text-xs font-semibold text-gray-800 mb-3">Subject Streaks</p>
            <div className="flex gap-3">
              {plan.subjectStreaks.map(ss => {
                const sc = SUBJECT_COLORS[ss.subject] ?? SUBJECT_COLORS.Biology
                const Icon = SUBJECT_ICONS[ss.subject] ?? BookOpen
                return (
                  <div key={ss.subject} className={`flex-1 flex flex-col items-center gap-1.5 rounded-xl py-2.5 ${sc.bg}`}>
                    <Icon size={14} className={sc.text} />
                    <p className={`text-base font-black ${sc.text}`}>{ss.streakDays}</p>
                    <p className="text-xs text-slate-400">{ss.subject.slice(0, 4)}</p>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {/* Heatmap */}
        {heatmapWeeks.length > 0 && (
          <div className="rounded-2xl bg-white border border-slate-100 shadow-sm px-4 py-3">
            <p className="text-xs font-semibold text-gray-800 mb-3">Study Activity (12 weeks)</p>
            <div className="flex gap-1 overflow-x-auto pb-1">
              {heatmapWeeks.map((week, wi) => (
                <div key={wi} className="flex flex-col gap-1">
                  {week.map(day => (
                    <div key={day.date} title={`${day.date}: ${day.count} tests`}
                      className={`h-3 w-3 rounded-sm ${HEATMAP_COLOR(day.count)}`} />
                  ))}
                </div>
              ))}
            </div>
            <div className="flex items-center gap-1.5 mt-2">
              <span className="text-xs text-slate-400">Less</span>
              {[0,1,2,4].map(c => <div key={c} className={`h-3 w-3 rounded-sm ${HEATMAP_COLOR(c)}`} />)}
              <span className="text-xs text-slate-400">More</span>
            </div>
          </div>
        )}
      </div>

      <div className="px-4 py-5 space-y-4 sm:px-8 sm:py-6">
        {/* Tabs */}
        <div className="flex gap-1 p-1 rounded-xl bg-slate-100 w-fit">
          {([
            { id: 'today',    label: `Today (${plan?.todayTaskCount ?? 0})` },
            { id: 'upcoming', label: 'Upcoming' },
            { id: 'mastered', label: 'Mastered' },
          ] as { id: Tab; label: string }[]).map(t => (
            <button key={t.id} onClick={() => setTab(t.id)}
              className={`rounded-lg px-4 py-1.5 text-xs font-semibold transition-all ${
                tab === t.id ? 'bg-white text-gray-800 shadow-sm' : 'text-slate-500 hover:text-gray-700'
              }`}>
              {t.label}
            </button>
          ))}
        </div>

        {isLoading ? (
          <div className="flex h-48 items-center justify-center">
            <div className="h-6 w-6 animate-spin rounded-full border-2 border-sky-600 border-t-transparent" />
          </div>
        ) : (
          <>
            {tab === 'today' && (
              <div className="space-y-3">
                {!plan?.todayTasks.length ? (
                  <div className="flex flex-col items-center justify-center py-16 gap-3 rounded-2xl border border-slate-100 bg-white">
                    <CheckCircle size={36} className="text-emerald-300" />
                    <p className="text-sm font-semibold text-gray-700">All caught up!</p>
                    <p className="text-xs text-slate-400">No chapters due for review today.</p>
                    <button onClick={() => navigate('/student/tests-module')}
                      className="mt-1 flex items-center gap-1.5 rounded-xl bg-sky-600 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-700">
                      <Sparkles size={12} /> Practice something new
                    </button>
                  </div>
                ) : (
                  <>
                    {plan.overdueTasks > 0 && (
                      <div className="flex items-center gap-2 rounded-xl bg-red-50 border border-red-100 px-3 py-2.5">
                        <Clock size={13} className="text-red-500 shrink-0" />
                        <p className="text-xs text-red-700 font-medium">
                          {plan.overdueTasks} overdue chapter{plan.overdueTasks > 1 ? 's' : ''} — review these first
                        </p>
                      </div>
                    )}
                    {plan.todayTasks.map(task => (
                      <TaskCard key={`${task.subject}-${task.chapter}`} task={task} onRevise={handleRevise} />
                    ))}
                  </>
                )}
              </div>
            )}

            {tab === 'upcoming' && (
              <div className="space-y-3">
                {!plan?.upcomingTasks.length ? (
                  <div className="flex flex-col items-center justify-center py-16 gap-2 rounded-2xl border border-slate-100 bg-white text-slate-400">
                    <TrendingUp size={32} className="text-slate-300" />
                    <p className="text-sm">No upcoming reviews scheduled yet.</p>
                    <p className="text-xs">Complete some tests to build your revision queue.</p>
                  </div>
                ) : (
                  plan.upcomingTasks.map(task => (
                    <div key={`${task.subject}-${task.chapter}`}
                      className="flex items-center gap-3 rounded-2xl border border-slate-100 bg-white px-4 py-3 shadow-sm">
                      <div className={`shrink-0 flex h-8 w-8 items-center justify-center rounded-xl ${SUBJECT_COLORS[task.subject]?.bg ?? 'bg-slate-50'}`}>
                        {(() => { const I = SUBJECT_ICONS[task.subject] ?? BookOpen; return <I size={14} className={SUBJECT_COLORS[task.subject]?.text ?? 'text-slate-500'} /> })()}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-gray-800 truncate">{task.chapter}</p>
                        <p className="text-xs text-slate-400">{task.subject} · {task.accuracy}% accuracy</p>
                        {task.confidenceRating > 0 && (
                          <div className="flex gap-0.5 mt-0.5">
                            {[1,2,3,4,5].map(n => <Star key={n} size={9} className={n <= task.confidenceRating ? 'text-amber-400' : 'text-slate-200'} fill={n <= task.confidenceRating ? 'currentColor' : 'none'} />)}
                          </div>
                        )}
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-xs font-semibold text-slate-600">{task.reason}</p>
                        <p className="text-xs text-slate-400">every {task.reviewIntervalDays}d</p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {tab === 'mastered' && (
              <div className="space-y-3">
                {!plan?.masteredChapters.length ? (
                  <div className="flex flex-col items-center justify-center py-16 gap-2 rounded-2xl border border-slate-100 bg-white text-slate-400">
                    <Target size={32} className="text-slate-300" />
                    <p className="text-sm">No mastered chapters yet.</p>
                    <p className="text-xs">Score 70%+ consistently to master a chapter.</p>
                  </div>
                ) : (
                  <>
                    <div className="flex items-center gap-2 rounded-xl bg-emerald-50 border border-emerald-100 px-3 py-2.5">
                      <CheckCircle size={13} className="text-emerald-600 shrink-0" />
                      <p className="text-xs text-emerald-700 font-medium">
                        These chapters are on long review intervals — keep it up!
                      </p>
                    </div>
                    {plan.masteredChapters.map(task => (
                      <div key={`${task.subject}-${task.chapter}`}
                        className="flex items-center gap-3 rounded-2xl border border-emerald-100 bg-white px-4 py-3 shadow-sm">
                        <div className="shrink-0 flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50">
                          <CheckCircle size={15} className="text-emerald-500" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-gray-800 truncate">{task.chapter}</p>
                          <p className="text-xs text-slate-400">{task.subject}</p>
                          {task.note && <p className="text-xs text-amber-600 mt-0.5 truncate">📝 {task.note}</p>}
                        </div>
                        <div className="text-right shrink-0">
                          <p className="text-xs font-bold text-emerald-600">{task.accuracy}%</p>
                          <p className="text-xs text-slate-400">{task.reason}</p>
                          {task.confidenceRating > 0 && (
                            <div className="flex gap-0.5 justify-end mt-0.5">
                              {[1,2,3,4,5].map(n => <Star key={n} size={9} className={n <= task.confidenceRating ? 'text-amber-400' : 'text-slate-200'} fill={n <= task.confidenceRating ? 'currentColor' : 'none'} />)}
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
