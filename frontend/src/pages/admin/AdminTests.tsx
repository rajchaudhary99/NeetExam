import { adminApi, type AdminAttempt } from '@/api/admin'
import { useQuery } from '@tanstack/react-query'
import { BookOpen, CheckCircle, ChevronRight, MinusCircle, Search, X, XCircle } from 'lucide-react'
import { useState } from 'react'

function ScoreBadge({ pct }: { pct: number }) {
  const cls = pct >= 70 ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
    : pct >= 40 ? 'bg-amber-50 text-amber-700 border-amber-200'
    : 'bg-red-50 text-red-600 border-red-200'
  return <span className={`rounded-full border px-2.5 py-0.5 text-xs font-bold ${cls}`}>{pct}%</span>
}

function fmt(s: number) {
  if (s < 60) return `${s}s`
  return `${Math.floor(s / 60)}m ${s % 60}s`
}

function ResultModal({ attemptId, studentName, onClose }: { attemptId: string; studentName: string; onClose: () => void }) {
  const [filter, setFilter] = useState<'all' | 'wrong' | 'skipped'>('all')

  const { data: result, isLoading } = useQuery({
    queryKey: ['admin-result', attemptId],
    queryFn: () => adminApi.getAttemptResult(attemptId).then(r => r.data),
  })

  const filtered = result?.questionReviews.filter(q => {
    if (filter === 'wrong') return !q.isCorrect && !q.wasSkipped
    if (filter === 'skipped') return q.wasSkipped
    return true
  }) ?? []

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-end">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative z-10 flex h-full w-full max-w-2xl flex-col bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4 shrink-0">
          <div>
            <p className="text-xs font-semibold text-indigo-600 uppercase tracking-wide">{studentName}</p>
            <h2 className="text-base font-bold text-gray-900 truncate max-w-sm">{result?.testTitle ?? '…'}</h2>
          </div>
          <button onClick={onClose} className="flex h-8 w-8 items-center justify-center rounded-lg hover:bg-slate-100">
            <X size={16} className="text-slate-500" />
          </button>
        </div>

        {isLoading ? (
          <div className="flex flex-1 items-center justify-center">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-indigo-500 border-t-transparent" />
          </div>
        ) : result ? (
          <>
            {/* Score summary */}
            <div className="grid grid-cols-4 gap-3 px-6 py-4 border-b border-slate-100 shrink-0">
              {[
                { label: 'Score',   value: `${result.rawScore}/${result.maxScore}`, color: 'text-indigo-600' },
                { label: 'Correct', value: result.correctCount,   color: 'text-emerald-600' },
                { label: 'Wrong',   value: result.incorrectCount, color: 'text-red-500' },
                { label: 'Skipped', value: result.skippedCount,   color: 'text-slate-500' },
              ].map(({ label, value, color }) => (
                <div key={label} className="rounded-xl bg-slate-50 border border-slate-100 p-3 text-center">
                  <p className={`text-lg font-black ${color}`}>{value}</p>
                  <p className="text-[10px] text-slate-400">{label}</p>
                </div>
              ))}
            </div>

            {/* Chapter breakdown */}
            <div className="px-6 py-3 border-b border-slate-100 shrink-0">
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">Chapter Breakdown</p>
              <div className="space-y-1.5">
                {result.chapterBreakdown.map(ch => (
                  <div key={ch.chapter} className="flex items-center gap-3">
                    <p className="text-xs text-gray-700 w-40 truncate shrink-0">{ch.chapter}</p>
                    <div className="flex-1 h-1.5 rounded-full bg-slate-100 overflow-hidden">
                      <div className={`h-full rounded-full ${ch.accuracy >= 70 ? 'bg-emerald-500' : ch.accuracy >= 40 ? 'bg-amber-400' : 'bg-red-400'}`}
                        style={{ width: `${ch.accuracy}%` }} />
                    </div>
                    <span className="text-xs font-bold text-slate-600 w-8 text-right shrink-0">{ch.accuracy}%</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Filter */}
            <div className="flex gap-2 px-6 py-3 border-b border-slate-100 shrink-0">
              {(['all', 'wrong', 'skipped'] as const).map(f => (
                <button key={f} onClick={() => setFilter(f)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition-all ${
                    filter === f ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                  }`}>
                  {f} {f === 'all' ? `(${result.questionReviews.length})` : f === 'wrong' ? `(${result.incorrectCount})` : `(${result.skippedCount})`}
                </button>
              ))}
            </div>

            {/* Questions */}
            <div className="flex-1 overflow-y-auto px-6 py-4 space-y-3">
              {filtered.map(q => (
                <div key={q.questionId} className={`rounded-2xl border overflow-hidden ${
                  q.isCorrect ? 'border-emerald-100' : q.wasSkipped ? 'border-slate-100' : 'border-red-100'
                }`}>
                  {/* Q header */}
                  <div className={`flex items-center justify-between px-4 py-2.5 ${
                    q.isCorrect ? 'bg-emerald-50' : q.wasSkipped ? 'bg-slate-50' : 'bg-red-50'
                  }`}>
                    <div className="flex items-center gap-2">
                      {q.isCorrect
                        ? <CheckCircle size={13} className="text-emerald-600" />
                        : q.wasSkipped
                        ? <MinusCircle size={13} className="text-slate-400" />
                        : <XCircle size={13} className="text-red-500" />}
                      <span className="text-xs font-semibold text-gray-700">Q{q.questionNumber}</span>
                      <span className="rounded-full bg-white border border-slate-200 px-2 py-0.5 text-[10px] text-slate-500">{q.chapter}</span>
                    </div>
                    <span className="text-[10px] text-slate-400">{fmt(q.timeSpentSeconds)}</span>
                  </div>

                  <div className="px-4 py-3">
                    <p className="text-sm text-gray-800 leading-relaxed mb-3">{q.text}</p>
                    <div className="grid grid-cols-1 gap-1 sm:grid-cols-2">
                      {q.options.map((opt, oi) => (
                        <div key={oi} className={`flex items-center gap-2 rounded-xl px-3 py-2 text-xs border ${
                          oi === q.correctOption
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-800 font-medium'
                            : oi === q.givenAnswer && !q.isCorrect
                            ? 'bg-red-50 border-red-200 text-red-700'
                            : 'bg-slate-50 border-slate-100 text-slate-500'
                        }`}>
                          <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md text-[10px] font-bold ${
                            oi === q.correctOption ? 'bg-emerald-200 text-emerald-800'
                            : oi === q.givenAnswer && !q.isCorrect ? 'bg-red-200 text-red-700'
                            : 'bg-slate-200 text-slate-500'
                          }`}>{['A','B','C','D'][oi]}</span>
                          <span className="flex-1">{opt}</span>
                          {oi === q.correctOption && <CheckCircle size={10} className="text-emerald-600 shrink-0" />}
                          {oi === q.givenAnswer && !q.isCorrect && <XCircle size={10} className="text-red-500 shrink-0" />}
                        </div>
                      ))}
                    </div>
                    {q.explanation && !q.wasSkipped && (
                      <div className={`mt-3 rounded-xl px-3 py-2.5 text-xs leading-relaxed ${
                        q.isCorrect ? 'bg-sky-50 text-sky-800 border border-sky-100' : 'bg-red-50 text-red-700 border border-red-100'
                      }`}>
                        💡 {q.explanation}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </>
        ) : null}
      </div>
    </div>
  )
}

export default function AdminTests() {
  const [search, setSearch] = useState('')
  const [filterStudent, setFilterStudent] = useState('all')
  const [selected, setSelected] = useState<AdminAttempt | null>(null)

  const { data: attempts = [], isLoading } = useQuery({
    queryKey: ['admin-attempts'],
    queryFn: () => adminApi.getAttempts().then(r => r.data),
  })

  const students = [...new Set(attempts.map(a => a.studentName))].sort()

  const filtered = attempts.filter(a => {
    const matchSearch = a.testTitle.toLowerCase().includes(search.toLowerCase()) ||
      a.studentName.toLowerCase().includes(search.toLowerCase())
    const matchStudent = filterStudent === 'all' || a.studentName === filterStudent
    return matchSearch && matchStudent
  })

  const avgPct = attempts.length ? Math.round(attempts.reduce((s, a) => s + a.percentage, 0) / attempts.length) : 0
  const topScore = attempts.length ? Math.max(...attempts.map(a => a.percentage)) : 0
  const totalCorrect = attempts.reduce((s, a) => s + a.correctCount, 0)
  const totalQs = attempts.reduce((s, a) => s + a.totalQuestions, 0)

  return (
    <div className="min-h-full bg-slate-50">
      {/* Hero */}
      <div className="relative overflow-hidden bg-gradient-to-br from-indigo-600 via-indigo-500 to-violet-500 px-6 pt-6 pb-14 text-white">
        <div className="pointer-events-none absolute -top-10 -right-10 h-48 w-48 rounded-full bg-white/10 blur-3xl" />
        <h1 className="text-xl font-bold">Student Attempts</h1>
        <p className="mt-0.5 text-sm text-indigo-200">Click any row to see full question-wise result</p>
      </div>

      {/* Stat cards overlap */}
      <div className="relative z-10 -mt-8 px-6">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { label: 'Total Attempts',   value: attempts.length },
            { label: 'Avg Score',        value: `${avgPct}%` },
            { label: 'Top Score',        value: `${topScore}%` },
            { label: 'Overall Accuracy', value: totalQs ? `${Math.round(totalCorrect / totalQs * 100)}%` : '—' },
          ].map(({ label, value }) => (
            <div key={label} className="rounded-2xl bg-white border border-slate-100 p-4 shadow-sm">
              <p className="text-2xl font-black text-gray-900">{value}</p>
              <p className="text-xs font-medium text-slate-400 mt-0.5">{label}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="px-6 py-5 space-y-4">
        {/* Filters */}
        <div className="flex flex-wrap gap-3">
          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input value={search} onChange={e => setSearch(e.target.value)}
              placeholder="Search test or student…"
              className="rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-4 text-sm text-gray-700 shadow-sm outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 w-64" />
          </div>
          <select value={filterStudent} onChange={e => setFilterStudent(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-gray-700 shadow-sm outline-none focus:border-indigo-400">
            <option value="all">All Students</option>
            {students.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>

        {/* Table */}
        <div className="rounded-2xl border border-slate-100 bg-white shadow-sm">
          <div className="border-b border-slate-100 px-6 py-3.5">
            <h2 className="text-sm font-semibold text-gray-900">{filtered.length} attempt{filtered.length !== 1 ? 's' : ''} · click a row to view questions</h2>
          </div>

          {isLoading ? (
            <div className="flex h-48 items-center justify-center">
              <div className="h-7 w-7 animate-spin rounded-full border-2 border-indigo-500 border-t-transparent" />
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex h-48 flex-col items-center justify-center gap-3 text-slate-400">
              <BookOpen size={28} className="text-slate-200" />
              <p className="text-sm">No attempts found</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-400">
                  <tr>
                    <th className="px-6 py-3">Student</th>
                    <th className="px-6 py-3">Test</th>
                    <th className="px-6 py-3">Score</th>
                    <th className="px-6 py-3">Breakdown</th>
                    <th className="px-6 py-3">Date</th>
                    <th className="px-6 py-3"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {filtered.map(a => (
                    <tr key={a.attemptId} onClick={() => setSelected(a)}
                      className="hover:bg-indigo-50/50 cursor-pointer transition-colors">
                      <td className="px-6 py-4">
                        <p className="font-semibold text-gray-900">{a.studentName}</p>
                        <p className="text-xs text-slate-400">{a.studentEmail}</p>
                      </td>
                      <td className="px-6 py-4 max-w-[200px]">
                        <p className="font-medium text-gray-700 truncate">{a.testTitle}</p>
                        <p className="text-xs text-slate-400">{a.totalQuestions} Qs</p>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <ScoreBadge pct={Math.round(a.percentage)} />
                          <span className="text-xs text-slate-500">{a.score}/{a.maxScore} pts</span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3 text-xs">
                          <span className="flex items-center gap-1 text-emerald-600 font-semibold"><CheckCircle size={11} />{a.correctCount}</span>
                          <span className="flex items-center gap-1 text-red-500 font-semibold"><XCircle size={11} />{a.incorrectCount}</span>
                          <span className="flex items-center gap-1 text-slate-400"><MinusCircle size={11} />{a.skippedCount}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-xs text-slate-500 whitespace-nowrap">
                        {new Date(a.submittedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                      </td>
                      <td className="px-6 py-4">
                        <ChevronRight size={14} className="text-slate-300" />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {selected && (
        <ResultModal
          attemptId={selected.attemptId}
          studentName={selected.studentName}
          onClose={() => setSelected(null)}
        />
      )}
    </div>
  )
}
