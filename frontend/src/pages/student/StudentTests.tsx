import { testsApi } from '@/api/tests'
import type { TestAttempt, MockTest } from '@/types'
import { useMutation, useQuery } from '@tanstack/react-query'
import {
  BookOpen, CheckCircle, ChevronDown, ChevronUp,
  Clock, FlaskConical, History, Loader2, Sparkles, XCircle
} from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'

const SUBJECT_MAP: Record<string, number> = { physics: 0, chemistry: 1, biology: 2 }

// Parse subject index and chapter from title like "Physics – Oscillations (10 Qs)" or "Physics – Oscillations"
function parseTitleMeta(test: MockTest): { subject: number; chapter: string } {
  const lower = test.title.toLowerCase()
  const subject = SUBJECT_MAP[Object.keys(SUBJECT_MAP).find(k => lower.startsWith(k)) ?? ''] ?? 0
  // Extract chapter: between "– " and " (" or end of string
  const match = test.title.match(/[–-]\s*(.+?)(?:\s*\(|$)/)
  const chapter = match?.[1]?.trim() ?? ''
  return { subject, chapter }
}

function AttemptRow({ attempt, index, onView }: { attempt: TestAttempt; index: number; onView: () => void }) {
  const maxScore = attempt.totalQuestions * 4
  const pct = Math.round(Math.max(0, attempt.score) / maxScore * 100)
  const isGood = pct >= 60, isMid = pct >= 40
  const scoreColor = isGood ? 'text-emerald-600' : isMid ? 'text-amber-600' : 'text-red-500'
  const barColor   = isGood ? 'bg-emerald-500'   : isMid ? 'bg-amber-400'   : 'bg-red-400'
  const badgeBg    = isGood ? 'bg-emerald-50 border-emerald-100' : isMid ? 'bg-amber-50 border-amber-100' : 'bg-red-50 border-red-100'

  return (
    <div className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm hover:shadow-md hover:border-sky-100 transition-all">
      <div className="flex items-center gap-3">
        {/* Attempt number */}
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-xs font-bold text-slate-500">
          #{index + 1}
        </div>
        <div className="flex-1 min-w-0">
          {/* Score + accuracy row */}
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <span className={`text-base font-bold ${scoreColor}`}>{attempt.score}<span className="text-xs font-normal text-slate-400">/{maxScore}</span></span>
              <span className={`rounded-full border px-2 py-0.5 text-xs font-semibold ${badgeBg} ${scoreColor}`}>{pct}%</span>
            </div>
            <span className="flex items-center gap-1 text-xs text-slate-400">
              <Clock size={10} />
              {new Date(attempt.submittedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
            </span>
          </div>
          {/* Progress bar */}
          <div className="h-2 rounded-full bg-slate-100 overflow-hidden mb-2">
            <div className={`h-full rounded-full ${barColor} transition-all duration-500`} style={{ width: `${pct}%` }} />
          </div>
          {/* Correct / Wrong */}
          <div className="flex items-center gap-3 text-xs">
            <span className="flex items-center gap-1 text-emerald-600 font-medium"><CheckCircle size={11} />{attempt.correctCount} correct</span>
            <span className="flex items-center gap-1 text-red-500 font-medium"><XCircle size={11} />{attempt.incorrectCount} wrong</span>
            <span className="text-slate-400">{attempt.skippedCount} skipped</span>
          </div>
        </div>
        <button onClick={onView}
          className="shrink-0 rounded-xl bg-sky-600 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-700 transition-colors shadow-sm">
          View
        </button>
      </div>
    </div>
  )
}

function TestCard({ test, attempts }: { test: MockTest; attempts: TestAttempt[] }) {
  const navigate = useNavigate()
  const [expanded, setExpanded] = useState(false)
  const testAttempts = attempts
    .filter(a => a.testId === test.id)
    .sort((a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime())

  const best = testAttempts.length
    ? Math.max(...testAttempts.map(a => Math.round(Math.max(0, a.score) / (a.totalQuestions * 4) * 100)))
    : null
  const hasAttempts = testAttempts.length > 0

  const retakeMutation = useMutation({
    mutationFn: () => {
      const { subject, chapter } = parseTitleMeta(test)
      return testsApi.generate({
        subject,
        chapter: chapter || undefined,
        questionCount: test.questions.length,
        durationMinutes: test.durationMinutes,
        difficulty: test.difficulty ?? 'Mixed',
        testType: test.testType ?? 'ChapterWise',
      }).then(r => r.data)
    },
    onSuccess: newTest => navigate(`/student/tests/${newTest.id}/take`),
  })

  return (
    <div className="rounded-2xl border border-slate-100 bg-white shadow-sm overflow-hidden transition hover:shadow-md hover:border-sky-100">
      <div className="p-5">
        {/* Header */}
        <div className="flex items-start gap-3 mb-4">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-500 to-sky-600 shadow-sm shadow-sky-200">
            <BookOpen size={18} className="text-white" />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-gray-900 text-sm leading-snug line-clamp-2">{test.title}</h3>
            <div className="flex flex-wrap items-center gap-2 mt-1 text-xs text-slate-400">
              <span className="flex items-center gap-1"><FlaskConical size={10} />{test.questions.length} Qs</span>
              <span>·</span>
              <span className="flex items-center gap-1"><Clock size={10} />{test.durationMinutes} min</span>
            </div>
          </div>
          {hasAttempts && best !== null && (
            <div className="shrink-0 text-right">
              <p className={`text-lg font-bold ${best >= 60 ? 'text-emerald-600' : best >= 40 ? 'text-amber-600' : 'text-red-500'}`}>{best}%</p>
              <p className="text-xs text-slate-400">Best</p>
            </div>
          )}
        </div>

        {/* Attempt badge */}
        {hasAttempts && (
          <div className="flex items-center gap-2 mb-4">
            <div className="flex -space-x-1">
              {testAttempts.slice(0, 3).map((_, i) => (
                <div key={i} className="h-5 w-5 rounded-full bg-sky-100 border-2 border-white flex items-center justify-center">
                  <span className="text-[8px] font-bold text-sky-600">{i + 1}</span>
                </div>
              ))}
            </div>
            <span className="text-xs text-slate-500">{testAttempts.length} attempt{testAttempts.length !== 1 ? 's' : ''}</span>
          </div>
        )}

        {/* Actions */}
        <div className="flex gap-2">
          {hasAttempts ? (
            <>
              <button
                onClick={() => testsApi.getResult(testAttempts[0].id).then(r =>
                  navigate(`/student/tests/${test.id}/result`, { state: { result: r.data } })
                )}
                className="flex-1 flex items-center justify-center gap-1.5 rounded-xl bg-sky-600 py-2.5 text-xs font-semibold text-white hover:bg-sky-700 transition-colors shadow-sm">
                📊 View Last Result
              </button>
              <button
                onClick={() => retakeMutation.mutate()}
                disabled={retakeMutation.isPending}
                className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition-colors shadow-sm disabled:opacity-60">
                {retakeMutation.isPending ? <Loader2 size={12} className="animate-spin" /> : '↺'}
              </button>
            </>
          ) : (
            <button
              onClick={() => navigate(`/student/tests/${test.id}/take`)}
              className="flex-1 flex items-center justify-center gap-1.5 rounded-xl bg-sky-600 py-2.5 text-xs font-semibold text-white hover:bg-sky-700 transition-colors shadow-sm">
              ▶ Start Test
            </button>
          )}
          {hasAttempts && (
            <button onClick={() => setExpanded(e => !e)}
              className={`flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition-colors ${
                expanded ? 'border-sky-200 bg-sky-50 text-sky-700' : 'border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}>
              <History size={13} />
              {expanded ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
            </button>
          )}
        </div>
      </div>

      {/* Attempt history */}
      {expanded && hasAttempts && (
        <div className="border-t border-slate-100 bg-slate-50/40 px-4 py-4 space-y-3">
          <div className="flex items-center justify-between mb-1">
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide">Attempt History</p>
            <span className="text-xs text-slate-400">{testAttempts.length} total</span>
          </div>
          {testAttempts.map((a, i) => (
            <AttemptRow key={a.id} attempt={a} index={i} onView={() =>
              testsApi.getResult(a.id).then(r =>
                navigate(`/student/tests/${test.id}/result`, { state: { result: r.data } })
              )
            } />
          ))}
        </div>
      )}
    </div>
  )
}

export default function StudentTests() {
  const navigate = useNavigate()

  const { data: tests, isLoading: testsLoading } = useQuery({
    queryKey: ['tests'],
    queryFn: () => testsApi.list().then(r => r.data),
  })
  const { data: attempts } = useQuery({
    queryKey: ['attempts'],
    queryFn: () => testsApi.myAttempts().then(r => r.data),
  })

  const bestPct = attempts?.length
    ? Math.max(...attempts.map(a => Math.round(Math.max(0, a.score) / (a.totalQuestions * 4) * 100)))
    : 0

  return (
    <div className="min-h-full bg-slate-50">

      {/* Hero */}
      <div className="relative overflow-hidden bg-gradient-to-br from-sky-700 via-sky-600 to-sky-500 px-5 pt-8 pb-8 sm:px-8">
        <div className="pointer-events-none absolute -top-10 -right-10 h-60 w-60 rounded-full bg-white/10 blur-3xl" />
        <div className="pointer-events-none absolute bottom-0 left-1/3 h-32 w-32 rounded-full bg-sky-400/20 blur-2xl" />

        {/* Top row */}
        <div className="relative flex items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/20">
              <BookOpen size={16} className="text-white" />
            </div>
            <div>
              <p className="text-xs font-bold text-sky-100/70 uppercase tracking-widest">My Tests</p>
              <h1 className="text-2xl font-extrabold text-white leading-tight">Test Library</h1>
            </div>
          </div>
          <button onClick={() => navigate('/student/tests-module')}
            className="flex items-center gap-2 rounded-xl bg-white text-sky-700 px-4 py-2 text-sm font-bold shadow-lg hover:bg-sky-50 transition-all active:scale-95">
            <Sparkles size={14} className="text-sky-500" />
            New Test
          </button>
        </div>

        {/* Stat cards */}
        <div className="relative grid grid-cols-3 gap-3">
          {[
            { label: 'Tests',    value: tests?.length ?? 0,                      icon: BookOpen  },
            { label: 'Attempts', value: attempts?.length ?? 0,                   icon: History   },
            { label: 'Best',     value: attempts?.length ? `${bestPct}%` : '—', icon: Sparkles  },
          ].map(({ label, value, icon: Icon }) => (
            <div key={label} className="rounded-2xl bg-white/15 border border-white/20 backdrop-blur px-4 py-3 flex items-center gap-3">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/20">
                <Icon size={14} className="text-white" />
              </div>
              <div>
                <p className="text-xl font-extrabold text-white leading-none">{value}</p>
                <p className="text-xs text-sky-200/80 mt-0.5">{label}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="px-4 pt-5 pb-6 space-y-4 sm:px-8 max-w-3xl mx-auto">

        {/* Test list */}
        {testsLoading ? (
          <div className="flex h-32 items-center justify-center">
            <div className="h-6 w-6 animate-spin rounded-full border-2 border-sky-600 border-t-transparent" />
          </div>
        ) : !tests?.length ? (
          <div className="flex h-48 flex-col items-center justify-center gap-3 rounded-2xl border border-slate-100 bg-white shadow-sm">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100">
              <BookOpen size={26} className="text-slate-300" />
            </div>
            <div className="text-center">
              <p className="text-sm font-medium text-slate-500">No tests yet</p>
              <p className="text-xs text-slate-400 mt-0.5">Generate your first test above!</p>
            </div>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {tests.map(t => (
              <TestCard key={t.id} test={t} attempts={attempts ?? []} />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
