import { analyticsApi } from '@/api/tests'
import { useQuery } from '@tanstack/react-query'
import { Award, Target, TrendingUp, Zap, Atom, Dna, BookOpen } from 'lucide-react'
import { useState } from 'react'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useNavigate } from 'react-router-dom'

const SUBJECT_ICONS: Record<string, React.ElementType> = { Physics: Zap, Chemistry: Atom, Biology: Dna }
const SUBJECT_COLORS: Record<string, { text: string; bar: string; bg: string; border: string }> = {
  Physics:   { text: 'text-sky-600',     bar: 'bg-sky-500',     bg: 'bg-sky-50',     border: 'border-sky-100' },
  Chemistry: { text: 'text-emerald-600', bar: 'bg-emerald-500', bg: 'bg-emerald-50', border: 'border-emerald-100' },
  Biology:   { text: 'text-rose-600',    bar: 'bg-rose-500',    bg: 'bg-rose-50',    border: 'border-rose-100' },
}
const LEVEL_COLORS: Record<string, string> = {
  Strong:  'bg-emerald-50 text-emerald-700 border-emerald-200',
  Average: 'bg-amber-50 text-amber-700 border-amber-200',
  Weak:    'bg-red-50 text-red-600 border-red-200',
}

type DrillTab = 'overview' | 'subjects' | 'chapters'

export default function StudentPerformance() {
  const navigate = useNavigate()
  const [drillTab, setDrillTab] = useState<DrillTab>('overview')
  const [chapterFilter, setChapterFilter] = useState<'all' | 'weak' | 'strong'>('all')

  const { data: analytics, isLoading } = useQuery({
    queryKey: ['analytics-me'],
    queryFn: () => analyticsApi.me().then(r => r.data),
  })

  if (isLoading) return (
    <div className="flex h-64 items-center justify-center bg-slate-50">
      <div className="h-6 w-6 animate-spin rounded-full border-2 border-sky-600 border-t-transparent" />
    </div>
  )

  const a = analytics
  const trend = a?.trendVsLast ?? 0
  const chartData = a?.scoreTrend.map(t => ({ name: t.label, score: t.percentage, marks: t.rawScore, max: t.maxScore })) ?? []

  const chapters = a?.scoreTrend.length
    ? (chapterFilter === 'weak' ? a.weakChapters : chapterFilter === 'strong' ? a.strongChapters : [...(a.weakChapters ?? []), ...(a.strongChapters ?? [])])
    : []

  return (
    <div className="min-h-full bg-slate-50">
      {/* Hero */}
      <div className="relative overflow-hidden bg-gradient-to-br from-sky-700 via-sky-600 to-sky-500 px-5 pt-6 pb-16 sm:px-8 sm:pt-8">
        <div className="pointer-events-none absolute -top-16 -right-16 h-64 w-64 rounded-full bg-white/10 blur-3xl" />
        <div className="relative">
          <p className="text-xs font-medium text-sky-100/80 uppercase tracking-wide">Analytics</p>
          <h1 className="mt-1 text-2xl font-bold text-white sm:text-3xl">Performance</h1>
          <p className="mt-1.5 text-sm text-sky-100/70">
            {a?.totalAttempts ?? 0} tests taken · Track your NEET progress
          </p>
        </div>
      </div>

      {/* Stat cards */}
      <div className="relative z-10 -mt-8 px-4 sm:px-8">
        <div className="grid grid-cols-3 gap-3 sm:gap-4">
          {[
            { label: 'Avg Accuracy', value: `${a?.overallAccuracy ?? 0}%`, icon: Target,    gradient: 'from-sky-500 to-sky-600',      shadow: 'shadow-sky-200' },
            { label: 'Best Score',   value: `${a?.bestScore ?? 0}%`,       icon: Award,     gradient: 'from-amber-500 to-orange-500',  shadow: 'shadow-amber-200' },
            { label: 'Trend',        value: trend === 0 ? '—' : `${trend > 0 ? '+' : ''}${trend}%`,
              icon: TrendingUp,
              gradient: trend >= 0 ? 'from-emerald-500 to-teal-600' : 'from-red-500 to-rose-600',
              shadow: trend >= 0 ? 'shadow-emerald-200' : 'shadow-red-200' },
          ].map(({ label, value, icon: Icon, gradient, shadow }) => (
            <div key={label} className="rounded-2xl bg-white border border-slate-100 p-4 shadow-sm sm:p-5">
              <div className={`mb-2.5 inline-flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br ${gradient} shadow-md ${shadow}`}>
                <Icon size={16} className="text-white" />
              </div>
              <p className="text-xl font-bold text-gray-900 sm:text-2xl">{value}</p>
              <p className="mt-0.5 text-xs font-medium text-slate-400">{label}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="px-4 py-5 space-y-5 sm:px-8 sm:py-6">

        {/* Drill-down tabs */}
        <div className="flex gap-1 p-1 rounded-xl bg-slate-100 w-fit">
          {(['overview', 'subjects', 'chapters'] as DrillTab[]).map(t => (
            <button key={t} onClick={() => setDrillTab(t)}
              className={`rounded-lg px-4 py-1.5 text-xs font-semibold capitalize transition-all ${
                drillTab === t ? 'bg-white text-gray-800 shadow-sm' : 'text-slate-500 hover:text-gray-700'
              }`}>
              {t}
            </button>
          ))}
        </div>

        {/* Overview tab */}
        {drillTab === 'overview' && (
          <>
            <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm sm:p-6">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="font-semibold text-gray-900">Score History</h2>
                  <p className="text-xs text-slate-400">Accuracy across all attempts</p>
                </div>
                {trend !== 0 && (
                  <span className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${
                    trend > 0 ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-600'
                  }`}>
                    <TrendingUp size={10} />
                    {trend > 0 ? '+' : ''}{trend}% vs last
                  </span>
                )}
              </div>
              {chartData.length === 0 ? (
                <div className="flex h-48 flex-col items-center justify-center rounded-xl bg-slate-50 gap-2">
                  <TrendingUp size={22} className="text-slate-300" />
                  <p className="text-sm text-slate-400">No attempts yet</p>
                  <button onClick={() => navigate('/student/tests-module')}
                    className="text-xs font-medium text-sky-600 hover:underline">Take your first test →</button>
                </div>
              ) : (
                <ResponsiveContainer width="100%" height={220}>
                  <AreaChart data={chartData}>
                    <defs>
                      <linearGradient id="perfGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%"  stopColor="#0ea5e9" stopOpacity={0.15} />
                        <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                    <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} width={28} />
                    <Tooltip
                      contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.1)', fontSize: '12px' }}
                      formatter={(v: any, _: any, p: any) => [`${v}% (${p.payload.marks}/${p.payload.max} marks)`, 'Score']}
                    />
                    <Area type="monotone" dataKey="score" stroke="#0ea5e9" strokeWidth={2.5}
                      fill="url(#perfGrad)" dot={{ fill: '#0ea5e9', r: 3, strokeWidth: 0 }}
                      activeDot={{ r: 5, fill: '#0ea5e9' }} />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </div>

            {/* Weak / Strong summary */}
            {(a?.weakChapters.length ?? 0) > 0 && (
              <div className="rounded-2xl border border-red-100 bg-red-50 p-5">
                <p className="text-xs font-semibold text-red-700 mb-3 uppercase tracking-wide">⚠️ Needs Attention</p>
                <div className="space-y-2">
                  {a!.weakChapters.slice(0, 3).map(c => (
                    <div key={c.chapter} className="flex items-center justify-between rounded-xl bg-white border border-red-100 px-3 py-2">
                      <div>
                        <p className="text-xs font-semibold text-gray-800">{c.chapter}</p>
                        <p className="text-xs text-slate-400">{c.subject} · {c.totalQuestions} questions</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-red-500">{c.accuracy}%</span>
                        <button onClick={() => navigate('/student/tests-module', { state: { aiats: { subject: ['Physics','Chemistry','Biology'].indexOf(c.subject), chapter: c.chapter } } })}
                          className="rounded-lg bg-sky-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-sky-700">
                          Practice
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}

        {/* Subjects tab */}
        {drillTab === 'subjects' && (
          <div className="space-y-3">
            {!a?.subjectBreakdown.length ? (
              <div className="flex h-32 items-center justify-center rounded-2xl border border-slate-100 bg-white text-slate-400">
                <p className="text-sm">No data yet — attempt some tests first.</p>
              </div>
            ) : a.subjectBreakdown.map(s => {
              const sc = SUBJECT_COLORS[s.subject] ?? SUBJECT_COLORS.Physics
              const Icon = SUBJECT_ICONS[s.subject] ?? BookOpen
              return (
                <div key={s.subject} className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2.5">
                      <div className={`flex h-9 w-9 items-center justify-center rounded-xl ${sc.bg}`}>
                        <Icon size={16} className={sc.text} />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-gray-900">{s.subject}</p>
                        <p className="text-xs text-slate-400">{s.totalQuestions} questions attempted</p>
                      </div>
                    </div>
                    <span className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${LEVEL_COLORS[s.level]}`}>{s.level}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="flex-1 h-2 rounded-full bg-slate-100 overflow-hidden">
                      <div className={`h-full rounded-full ${sc.bar} transition-all duration-700`} style={{ width: `${s.accuracy}%` }} />
                    </div>
                    <span className={`text-sm font-bold ${sc.text}`}>{s.accuracy}%</span>
                  </div>
                  <div className="mt-3 flex gap-4 text-xs text-slate-400">
                    <span className="text-emerald-600 font-medium">{s.correctCount} correct</span>
                    <span className="text-red-500 font-medium">{s.totalQuestions - s.correctCount} wrong/skipped</span>
                  </div>
                </div>
              )
            })}
          </div>
        )}

        {/* Chapters tab */}
        {drillTab === 'chapters' && (
          <div className="space-y-4">
            <div className="flex gap-2">
              {(['all', 'weak', 'strong'] as const).map(f => (
                <button key={f} onClick={() => setChapterFilter(f)}
                  className={`rounded-full px-3 py-1.5 text-xs font-semibold capitalize transition ${
                    chapterFilter === f ? 'bg-sky-600 text-white' : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}>
                  {f}
                </button>
              ))}
            </div>
            {!chapters.length ? (
              <div className="flex h-32 items-center justify-center rounded-2xl border border-slate-100 bg-white text-slate-400">
                <p className="text-sm">No chapter data yet.</p>
              </div>
            ) : (
              <div className="space-y-2">
                {chapters.map(c => {
                  const sc = SUBJECT_COLORS[c.subject] ?? SUBJECT_COLORS.Physics
                  return (
                    <div key={`${c.subject}-${c.chapter}`} className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm">
                      <div className="flex items-center justify-between mb-2">
                        <div>
                          <p className="text-sm font-semibold text-gray-800">{c.chapter}</p>
                          <p className="text-xs text-slate-400">{c.subject} · {c.totalQuestions} Qs · {c.attemptCount} attempts</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className={`rounded-full border px-2 py-0.5 text-xs font-semibold ${LEVEL_COLORS[c.level]}`}>{c.level}</span>
                          {c.level === 'Weak' && (
                            <button onClick={() => navigate('/student/tests-module', { state: { aiats: { subject: ['Physics','Chemistry','Biology'].indexOf(c.subject), chapter: c.chapter } } })}
                              className="rounded-lg bg-sky-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-sky-700">
                              Practice
                            </button>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="flex-1 h-1.5 rounded-full bg-slate-100 overflow-hidden">
                          <div className={`h-full rounded-full ${sc.bar} transition-all duration-700`} style={{ width: `${c.accuracy}%` }} />
                        </div>
                        <span className={`text-xs font-bold ${sc.text}`}>{c.accuracy}%</span>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        )}

        {/* Attempt history table — always shown in overview */}
        {drillTab === 'overview' && chartData.length > 0 && (
          <div className="rounded-2xl border border-slate-100 bg-white shadow-sm overflow-hidden">
            <div className="border-b border-slate-100 px-5 py-4 sm:px-6">
              <h2 className="font-semibold text-gray-900">Attempt History</h2>
              <p className="text-xs text-slate-400 mt-0.5">All attempts with NEET marking</p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm min-w-[480px]">
                <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-400">
                  <tr>
                    <th className="px-5 py-3">#</th>
                    <th className="px-5 py-3">Marks</th>
                    <th className="px-5 py-3">Accuracy</th>
                    <th className="px-5 py-3">Grade</th>
                    <th className="px-5 py-3">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {a!.scoreTrend.map((t, i) => {
                    const p = t.percentage
                    const grade = p >= 80 ? { label: 'A', color: 'text-emerald-700 bg-emerald-50 border-emerald-100' }
                      : p >= 60 ? { label: 'B', color: 'text-sky-700 bg-sky-50 border-sky-100' }
                      : p >= 40 ? { label: 'C', color: 'text-amber-700 bg-amber-50 border-amber-100' }
                      : { label: 'D', color: 'text-red-700 bg-red-50 border-red-100' }
                    return (
                      <tr key={i} className="hover:bg-slate-50 transition-colors">
                        <td className="px-5 py-4 text-slate-400 font-medium">{i + 1}</td>
                        <td className="px-5 py-4">
                          <span className="font-bold text-gray-800">{t.rawScore} <span className="text-slate-400 font-normal">/ {t.maxScore}</span></span>
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-2.5">
                            <div className="h-1.5 w-20 overflow-hidden rounded-full bg-slate-100">
                              <div className={`h-full rounded-full ${p >= 60 ? 'bg-sky-500' : p >= 40 ? 'bg-amber-400' : 'bg-red-400'}`}
                                style={{ width: `${p}%` }} />
                            </div>
                            <span className={`text-xs font-bold ${p >= 60 ? 'text-sky-600' : p >= 40 ? 'text-amber-600' : 'text-red-500'}`}>{p}%</span>
                          </div>
                        </td>
                        <td className="px-5 py-4">
                          <span className={`rounded-lg border px-2.5 py-1 text-xs font-bold ${grade.color}`}>{grade.label}</span>
                        </td>
                        <td className="px-5 py-4 text-slate-500 text-xs">
                          {new Date(t.submittedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
