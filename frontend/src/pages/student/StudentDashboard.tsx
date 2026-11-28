import { analyticsApi, testsApi } from '@/api/tests'
import { scheduleApi } from '@/api/schedule'
import { useAuth } from '@/context/AuthContext'
import { useQuery } from '@tanstack/react-query'
import {
  AlertTriangle, Atom, Award, BookOpen, CalendarDays,
  ChevronRight, Dna, Flame, FlaskConical, Sparkles, Target,
  TrendingDown, TrendingUp, Zap
} from 'lucide-react'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useNavigate } from 'react-router-dom'

function getGreeting() {
  const h = new Date().getHours()
  if (h < 12) return 'Good morning'
  if (h < 17) return 'Good afternoon'
  return 'Good evening'
}

const SUBJECT_CONFIG = [
  { key: 'Physics',   icon: Zap,  color: 'text-sky-600',     bg: 'bg-sky-500',     track: 'bg-sky-100' },
  { key: 'Chemistry', icon: Atom, color: 'text-emerald-600', bg: 'bg-emerald-500', track: 'bg-emerald-100' },
  { key: 'Biology',   icon: Dna,  color: 'text-rose-600',    bg: 'bg-rose-500',    track: 'bg-rose-100' },
]

function SubjectRadar({ subjects }: { subjects: { key: string; accuracy: number }[] }) {
  const size = 240
  const cx = size / 2
  const cy = size / 2
  const r = 72
  const angles = [-90, 150, 30].map(a => a * Math.PI / 180)
  const point = (angle: number, val: number) => ({
    x: cx + r * (Math.max(val, 4) / 100) * Math.cos(angle),
    y: cy + r * (Math.max(val, 4) / 100) * Math.sin(angle),
  })
  const gridPoint = (angle: number, pct: number) => ({
    x: cx + r * pct * Math.cos(angle),
    y: cy + r * pct * Math.sin(angle),
  })
  const axisEnd = angles.map(a => ({ x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) }))
  const values = subjects.map((s, i) => point(angles[i], s.accuracy))
  const polygon = values.map(p => `${p.x},${p.y}`).join(' ')
  const grids = [0.25, 0.5, 0.75, 1].map(pct =>
    angles.map(a => gridPoint(a, pct)).map(p => `${p.x},${p.y}`).join(' ')
  )
  const COLORS = ['#0ea5e9', '#10b981', '#f43f5e']
  // Fixed label positions with enough margin from edges
  const labelPos = [
    { x: cx,      y: cy - r - 16 }, // Physics — top center
    { x: 28,      y: cy + r * 0.72 + 8 }, // Chemistry — bottom left
    { x: size - 28, y: cy + r * 0.72 + 8 }, // Biology — bottom right
  ]
  return (
    <svg viewBox={`0 0 ${size} ${size}`} className="w-full max-w-[220px] mx-auto">
      {grids.map((pts, i) => (
        <polygon key={i} points={pts}
          fill={i === 3 ? 'rgba(241,245,249,0.6)' : 'none'}
          stroke="#e2e8f0" strokeWidth="1" />
      ))}
      {axisEnd.map((end, i) => (
        <line key={i} x1={cx} y1={cy} x2={end.x} y2={end.y}
          stroke="#cbd5e1" strokeWidth="1" strokeDasharray="3 2" />
      ))}
      <polygon points={polygon} fill="rgba(14,165,233,0.18)" />
      <polygon points={polygon} fill="none" stroke="#0ea5e9" strokeWidth="2" strokeLinejoin="round" />
      {values.map((p, i) => (
        <g key={i}>
          <circle cx={p.x} cy={p.y} r="6" fill={COLORS[i]} opacity="0.2" />
          <circle cx={p.x} cy={p.y} r="3.5" fill={COLORS[i]} stroke="white" strokeWidth="1.5" />
        </g>
      ))}
      {/* % near each point */}
      {subjects.map((s, i) => {
        const p = values[i]
        const offsets = [{ x: 0, y: -11 }, { x: -13, y: 7 }, { x: 13, y: 7 }]
        return s.accuracy > 0 ? (
          <text key={i} x={p.x + offsets[i].x} y={p.y + offsets[i].y}
            textAnchor="middle" dominantBaseline="middle"
            fontSize="8" fontWeight="700" fill={COLORS[i]}>
            {s.accuracy}%
          </text>
        ) : null
      })}
      {/* Axis labels */}
      {subjects.map((s, i) => (
        <text key={i} x={labelPos[i].x} y={labelPos[i].y}
          textAnchor="middle" dominantBaseline="middle"
          fontSize="10" fontWeight="700" fill="#64748b">
          {s.key}
        </text>
      ))}
    </svg>
  )
}

export default function StudentDashboard() {
  const { user } = useAuth()
  const navigate = useNavigate()

  const { data: allAttempts } = useQuery({ queryKey: ['my-attempts'], queryFn: () => testsApi.myAttempts().then(r => r.data) })
  const { data: allTests }    = useQuery({ queryKey: ['tests'],        queryFn: () => testsApi.list().then(r => r.data) })
  const { data: upcoming } = useQuery({ queryKey: ['schedule-upcoming'], queryFn: () => scheduleApi.getUpcoming().then(r => r.data) })
  const { data: analytics }= useQuery({ queryKey: ['analytics-me'],     queryFn: () => analyticsApi.me().then(r => r.data) })

  const chartData = analytics?.scoreTrend?.map(t => ({
    attempt: t.label, score: Math.round(t.percentage), marks: t.rawScore, max: t.maxScore,
  })) ?? []

  const avgScore  = analytics ? Math.round(analytics.overallAccuracy) : 0
  const best      = analytics ? Math.round(analytics.bestScore / analytics.bestScoreMax * 100) : 0
  const lastScore = analytics?.scoreTrend?.length
    ? Math.round(analytics.scoreTrend[analytics.scoreTrend.length - 1].percentage)
    : null
  const trend     = analytics ? Math.round(analytics.trendVsLast) : 0

  // Only show tests this user has attempted, sorted by most recent
  const myTestIds = new Set(allAttempts?.map(a => a.testId) ?? [])
  const recentTests = allTests?.filter(t => myTestIds.has(t.id)).slice(-3).reverse() ?? []
  const nextTest = upcoming?.[0] ?? null

  const subjectAccuracy = SUBJECT_CONFIG.map(s => ({
    ...s,
    accuracy: analytics?.subjectBreakdown.find(b => b.subject === s.key)?.accuracy ?? 0,
    level: analytics?.subjectBreakdown.find(b => b.subject === s.key)?.level ?? 'Average',
  }))

  // Last 5 scores for sparkline
  const sparkScores = analytics?.scoreTrend?.slice(-5).map(t => Math.round(t.percentage)) ?? []

  const { data: revision } = useQuery({
    queryKey: ['revision-plan'],
    queryFn: () => analyticsApi.revisionPlan().then(r => r.data),
    enabled: !!analytics,
  })

  const todayFocus = revision?.todayTasks?.[0] ?? null

  return (
    <div className="min-h-full bg-slate-50 overflow-x-hidden">

      {/* Hero */}
      <div className="relative overflow-hidden bg-gradient-to-br from-sky-700 via-sky-600 to-sky-500 px-4 pt-7 pb-20 sm:px-8 sm:pt-9">
        <div className="pointer-events-none absolute -top-20 -right-20 h-72 w-72 rounded-full bg-white/10 blur-3xl" />
        <div className="pointer-events-none absolute bottom-0 left-1/4 h-40 w-40 rounded-full bg-white/10 blur-2xl" />

        <div className="relative flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs font-medium text-sky-200 uppercase tracking-widest">{getGreeting()} 👋</p>
            <h1 className="mt-1.5 text-2xl font-bold text-white sm:text-3xl truncate">
              {user?.name?.split(' ')[0]}
            </h1>
            <p className="mt-1.5 text-sm text-sky-100/80 max-w-xs">
              {analytics?.totalAttempts
                ? <><span className="text-white font-semibold">{analytics.totalAttempts} tests</span> completed · Keep pushing!</>
                : 'Start your first test to track progress'}
            </p>

            {/* Streak badge */}
            {revision && revision.studyStreakDays > 0 && (
              <div className="mt-3 flex items-center gap-3">
                <div className="flex items-center gap-1.5 rounded-full bg-white/15 border border-white/20 px-3 py-1">
                  <Flame size={13} className="text-orange-300" />
                  <span className="text-xs font-bold text-white">{revision.studyStreakDays} day streak</span>
                </div>
                {revision.subjectStreaks.filter(s => s.streakDays > 0).map(s => (
                  <div key={s.subject} className="flex items-center gap-1 rounded-full bg-white/10 border border-white/15 px-2.5 py-1">
                    <span className="text-[10px] font-semibold text-sky-200">{s.subject.slice(0,3)} {s.streakDays}d</span>
                  </div>
                ))}
              </div>
            )}

            <div className="mt-4 flex flex-wrap gap-2">
              <button onClick={() => navigate('/student/tests-module')}
                className="flex items-center gap-2 rounded-xl bg-white/20 border border-white/20 px-4 py-2 text-sm font-semibold text-white shadow-lg transition hover:bg-white/30 active:scale-95">
                <Sparkles size={14} /> Start Practice
              </button>
              <button onClick={() => navigate('/student/tests-module')}
                className="flex items-center gap-2 rounded-xl bg-sky-800/60 border border-sky-700/50 px-4 py-2 text-sm font-semibold text-white transition hover:bg-sky-800 active:scale-95">
                <Zap size={14} /> Mock Test
              </button>
            </div>
          </div>

          {lastScore !== null && (
            <div className="hidden sm:flex flex-col items-center gap-2 shrink-0">
              {/* Score sparkline */}
              {sparkScores.length > 1 && (
                <div className="flex items-end gap-0.5 h-6 mb-1">
                  {sparkScores.map((s, i) => (
                    <div key={i} className="w-1.5 rounded-sm transition-all"
                      style={{
                        height: `${Math.max(20, s)}%`,
                        backgroundColor: i === sparkScores.length - 1 ? 'white' : 'rgba(255,255,255,0.35)'
                      }} />
                  ))}
                </div>
              )}
              <div className="relative flex h-28 w-28 items-center justify-center">
                {/* Outer glow ring */}
                <div className="absolute inset-0 rounded-full bg-white/10 blur-md" />
                <svg className="absolute inset-0 -rotate-90" viewBox="0 0 100 100">
                  {/* Track */}
                  <circle cx="50" cy="50" r="40" fill="none" stroke="rgba(255,255,255,0.15)" strokeWidth="7" />
                  {/* Progress — always white, opacity varies by score */}
                  <circle cx="50" cy="50" r="40" fill="none"
                    stroke="white"
                    strokeOpacity={lastScore >= 60 ? 1 : lastScore >= 40 ? 0.75 : 0.5}
                    strokeWidth="7"
                    strokeDasharray={`${2 * Math.PI * 40}`}
                    strokeDashoffset={`${2 * Math.PI * 40 * (1 - lastScore / 100)}`}
                    strokeLinecap="round" />
                </svg>
                {/* Inner frosted circle */}
                <div className="relative flex h-[72px] w-[72px] flex-col items-center justify-center rounded-full bg-white/15 backdrop-blur-sm border border-white/20">
                  <p className="text-2xl font-black text-white leading-none">{lastScore}%</p>
                  <p className="text-[9px] text-sky-200 uppercase tracking-wider mt-0.5">Last test</p>
                </div>
              </div>
              {trend !== 0 && (analytics?.totalAttempts ?? 0) >= 2 && (
                <span className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold border ${
                  trend > 0
                    ? 'bg-white/15 border-white/20 text-white'
                    : 'bg-black/20 border-white/10 text-sky-200'
                }`}>
                  {trend > 0 ? <TrendingUp size={10} /> : <TrendingDown size={10} />}
                  {trend > 0 ? '+' : ''}{trend}%
                </span>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Stats overlap */}
      <div className="relative z-10 -mt-10 px-4 sm:px-8">
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {[
            { label: 'Tests Taken',  value: String(analytics?.totalAttempts ?? 0), icon: BookOpen,    from: 'from-sky-500',     to: 'to-sky-700' },
            { label: 'Avg Accuracy', value: `${avgScore}%`,                icon: Target,      from: 'from-emerald-500', to: 'to-teal-600' },
            { label: 'Best Score',   value: `${best}%`,                    icon: Award,       from: 'from-amber-500',   to: 'to-orange-500' },
            { label: 'Next AIATS',   value: nextTest?.testCode ?? '—',     icon: CalendarDays, from: 'from-sky-500',  to: 'to-sky-600' },
          ].map(({ label, value, icon: Icon, from, to }) => (
            <div key={label} className="rounded-2xl bg-white border border-slate-100 p-4 shadow-sm sm:p-5">
              <div className={`mb-3 inline-flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br ${from} ${to} shadow-sm`}>
                <Icon size={16} className="text-white" />
              </div>
              <p className="text-2xl font-black text-gray-900">{value}</p>
              <p className="mt-0.5 text-xs font-medium text-slate-400">{label}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="px-4 py-5 space-y-5 sm:px-8 sm:py-6 sm:space-y-5">

        {/* Next AIATS banner */}
        {nextTest && (
          <button onClick={() => navigate('/student/schedule')}
            className={`w-full rounded-2xl border p-4 flex items-center gap-4 text-left transition hover:shadow-md ${
              nextTest.daysUntil <= 7 ? 'border-red-200 bg-red-50' : 'border-sky-100 bg-sky-50'
            }`}>
            <div className={`shrink-0 flex h-12 w-12 flex-col items-center justify-center rounded-xl text-white font-black ${nextTest.daysUntil <= 7 ? 'bg-red-500' : 'bg-sky-600'}`}>
              <span className="text-lg leading-none">{nextTest.daysUntil}</span>
              <span className="text-[9px] uppercase tracking-wide opacity-80">days</span>
            </div>
            <div className="flex-1 min-w-0">
              <p className={`font-bold text-sm ${nextTest.daysUntil <= 7 ? 'text-red-800' : 'text-sky-900'}`}>
                {nextTest.testCode} — {nextTest.daysUntil === 0 ? 'Today!' : `in ${nextTest.daysUntil} days`}
              </p>
              <p className="text-xs text-slate-500 mt-0.5 truncate">
                {nextTest.isFullSyllabus ? 'Full Syllabus' : nextTest.physicsTopics || 'View topics →'}
              </p>
            </div>
            <ChevronRight size={16} className="shrink-0 text-slate-400" />
          </button>
        )}

        {/* Today's Focus card */}
        {todayFocus && (
          <div className="rounded-2xl border border-sky-100 bg-gradient-to-r from-sky-50 to-sky-100 p-4 flex items-center gap-4">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sky-600 shadow-sm">
              <Target size={18} className="text-white" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold text-sky-600 uppercase tracking-wide">Today's Focus</p>
              <p className="text-sm font-bold text-gray-900 truncate">{todayFocus.chapter}</p>
              <p className="text-xs text-slate-500 mt-0.5">
                {todayFocus.subject} · {todayFocus.accuracy}% accuracy ·
                <span className={`ml-1 font-semibold ${
                  todayFocus.priority === 'High' ? 'text-red-500' :
                  todayFocus.priority === 'Medium' ? 'text-amber-600' : 'text-emerald-600'
                }`}>{todayFocus.priority} priority</span>
              </p>
            </div>
            <button
              onClick={() => navigate('/student/tests-module', {
                state: { aiats: {
                  subject: ['Physics','Chemistry','Biology'].indexOf(todayFocus.subject),
                  chapter: todayFocus.chapter
                }}
              })}
              className="shrink-0 flex items-center gap-1.5 rounded-xl bg-sky-600 px-3 py-2 text-xs font-bold text-white hover:bg-sky-700 transition-colors">
              <Zap size={12} /> Practice
            </button>
          </div>
        )}

        {/* Chart + Subject accuracy */}
        <div className="grid gap-5 xl:grid-cols-5">

          {/* Score trend */}
          <div className="xl:col-span-3 rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="font-bold text-gray-900">Score Trend</h2>
                <p className="text-xs text-slate-400 mt-0.5">Accuracy across all attempts</p>
              </div>
            </div>
            {chartData.length === 0 ? (
              <div className="flex h-44 flex-col items-center justify-center rounded-xl bg-slate-50 gap-2">
                <TrendingUp size={28} className="text-slate-200" />
                <p className="text-sm text-slate-400">No attempts yet</p>
                <button onClick={() => navigate('/student/tests-module')} className="text-xs font-medium text-sky-600 hover:underline">
                  Take your first test →
                </button>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={190}>
                <AreaChart data={chartData}>
                  <defs>
                    <linearGradient id="scoreGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%"  stopColor="#0ea5e9" stopOpacity={0.2} />
                      <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                  <XAxis dataKey="attempt" tick={{ fontSize: 10, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 10, fill: '#94a3b8' }} axisLine={false} tickLine={false} width={28} />
                  <Tooltip
                    contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 24px rgba(0,0,0,0.1)', fontSize: '12px' }}
                    formatter={(v: any, _: any, p: any) => [`${v}% (${p.payload.marks}/${p.payload.max})`, 'Score']}
                  />
                  <Area type="monotone" dataKey="score" stroke="#0ea5e9" strokeWidth={2.5}
                    fill="url(#scoreGrad)"
                    dot={{ fill: '#0ea5e9', r: 3, strokeWidth: 0 }}
                    activeDot={{ r: 5, fill: '#0ea5e9' }} />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>

          {/* Subject Radar */}
          <div className="xl:col-span-2 rounded-2xl border border-slate-100 bg-white p-5 shadow-sm flex flex-col">
            <h2 className="font-bold text-gray-900 mb-1">Subject Radar</h2>
            <p className="text-xs text-slate-400 mb-4">Based on all attempts</p>
            {analytics ? (
              <div className="flex flex-col gap-1 flex-1">
                <SubjectRadar subjects={subjectAccuracy} />
                <div className="flex justify-around mt-3">
                  {subjectAccuracy.map(s => (
                    <div key={s.key} className="flex flex-col items-center gap-1">
                      <span className={`text-sm font-black ${
                        s.accuracy >= 70 ? 'text-emerald-600' : s.accuracy >= 40 ? 'text-amber-600' : 'text-red-500'
                      }`}>{s.accuracy}%</span>
                      <span className="text-[10px] text-slate-400 font-medium">{s.key.slice(0,4)}</span>
                      <span className={`rounded-full px-1.5 py-0.5 text-[9px] font-bold ${
                        s.level === 'Strong' ? 'bg-emerald-100 text-emerald-700' :
                        s.level === 'Average' ? 'bg-amber-100 text-amber-700' : 'bg-red-100 text-red-600'
                      }`}>{s.level}</span>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="flex flex-1 flex-col items-center justify-center gap-2 rounded-xl bg-slate-50">
                <Target size={24} className="text-slate-200" />
                <p className="text-xs text-slate-400">Attempt tests to see breakdown</p>
              </div>
            )}
          </div>
        </div>

        {/* Quick Actions */}
        <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
          <h2 className="font-bold text-gray-900 mb-4">Quick Actions</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { label: 'Practice',    desc: 'Topic-wise questions', icon: FlaskConical, color: 'text-sky-600',     bg: 'bg-sky-50',     border: 'border-sky-100',     dot: 'bg-sky-500',     action: () => navigate('/student/tests-module') },
              { label: 'Mock Test',   desc: 'Full timed exam',      icon: Zap,          color: 'text-amber-600',   bg: 'bg-amber-50',   border: 'border-amber-100',   dot: 'bg-amber-500',   action: () => navigate('/student/tests-module') },
              { label: 'Mistakes',    desc: 'Review wrong answers', icon: BookOpen,     color: 'text-rose-600',    bg: 'bg-rose-50',    border: 'border-rose-100',    dot: 'bg-rose-500',    action: () => navigate('/student/mistakes') },
            ].map(({ label, desc, icon: Icon, color, bg, border, action }) => (
              <button key={label} onClick={action}
                className={`group flex flex-col gap-3 rounded-2xl border ${border} ${bg} p-4 text-left transition hover:shadow-md hover:scale-[1.02] active:scale-[0.98]`}>
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white shadow-sm">
                  <Icon size={16} className={color} />
                </div>
                <div>
                  <p className={`text-sm font-bold ${color}`}>{label}</p>
                  <p className="text-xs text-slate-400 mt-0.5">{desc}</p>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Weak areas + Recent tests side by side */}
        <div className="grid gap-5 lg:grid-cols-2">

          {/* Weak areas */}
          {analytics && analytics.weakChapters.length > 0 && (
            <div className="rounded-2xl border border-orange-100 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-orange-100">
                    <AlertTriangle size={14} className="text-orange-600" />
                  </div>
                  <div>
                    <h2 className="font-bold text-gray-900 text-sm">Weak Areas</h2>
                    <p className="text-xs text-slate-400">Needs attention</p>
                  </div>
                </div>
                <button onClick={() => navigate('/student/performance')}
                  className="flex items-center gap-1 text-xs font-medium text-sky-600 hover:underline">
                  Full report <ChevronRight size={12} />
                </button>
              </div>
              <div className="space-y-2">
                {analytics.weakChapters.slice(0, 4).map(c => (
                  <div key={c.chapter} className="flex items-center gap-3 rounded-xl border border-slate-100 bg-slate-50 px-3 py-2.5">
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold text-gray-800 truncate">{c.chapter}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <div className="flex-1 h-1 rounded-full bg-slate-200">
                          <div className="h-full rounded-full bg-red-400" style={{ width: `${c.accuracy}%` }} />
                        </div>
                        <span className="text-xs font-bold text-red-500 shrink-0">{c.accuracy}%</span>
                      </div>
                    </div>
                    <button onClick={() => navigate('/student/tests-module', { state: { aiats: { subject: ['Physics','Chemistry','Biology'].indexOf(c.subject), chapter: c.chapter } } })}
                      className="shrink-0 rounded-lg bg-sky-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-sky-700">
                      Fix
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Recent tests */}
          <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="font-bold text-gray-900 text-sm">Recent Tests</h2>
                <p className="text-xs text-slate-400">Jump back in</p>
              </div>
              <button onClick={() => navigate('/student/tests')}
                className="flex items-center gap-1 text-xs font-medium text-sky-600 hover:underline">
                All <ChevronRight size={12} />
              </button>
            </div>
            {!recentTests.length ? (
              <div className="flex flex-col items-center justify-center rounded-xl bg-slate-50 gap-2 py-10">
                <BookOpen size={28} className="text-slate-200" />
                <p className="text-sm text-slate-400">No tests yet</p>
                <button onClick={() => navigate('/student/tests-module')} className="text-xs font-medium text-sky-600 hover:underline">Generate one →</button>
              </div>
            ) : (
              <div className="space-y-2">
                {recentTests.map(t => (
                  <button key={t.id} onClick={() => navigate(`/student/tests/${t.id}/take`)}
                    className="group w-full flex items-center gap-3 rounded-xl border border-slate-100 bg-slate-50 px-3 py-3 text-left transition hover:border-sky-200 hover:bg-sky-50/50">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white border border-slate-100 shadow-sm">
                      <FlaskConical size={13} className="text-sky-500" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-gray-800 truncate">{t.title}</p>
                      <p className="text-xs text-slate-400">{t.questions.length} Qs · {t.durationMinutes} min</p>
                    </div>
                    <ChevronRight size={14} className="shrink-0 text-slate-300 group-hover:text-sky-500 transition-colors" />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Upcoming AIATS */}
        {upcoming && upcoming.length > 0 && (
          <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="font-bold text-gray-900">Upcoming AIATS</h2>
                <p className="text-xs text-slate-400 mt-0.5">AIATS Prime schedule</p>
              </div>
              <button onClick={() => navigate('/student/schedule')}
                className="flex items-center gap-1 text-xs font-medium text-sky-600 hover:underline">
                Schedule <ChevronRight size={12} />
              </button>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {upcoming.slice(0, 3).map(s => (
                <button key={s.id} onClick={() => navigate('/student/schedule')}
                  className={`group w-full rounded-2xl border p-4 text-left transition hover:shadow-md ${
                    s.daysUntil <= 7 ? 'border-red-100 bg-red-50' : 'border-slate-100 bg-slate-50 hover:bg-sky-50/40 hover:border-sky-200'
                  }`}>
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-bold text-gray-900 text-sm">{s.testCode}</span>
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                      s.daysUntil <= 7 ? 'bg-red-100 text-red-700' : 'bg-sky-100 text-sky-700'
                    }`}>{s.daysUntil}d</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-xs text-slate-500 mb-2">
                    <CalendarDays size={10} />
                    {new Date(s.testDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                  </div>
                  {s.isFullSyllabus
                    ? <span className="inline-block rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-700">Full Syllabus</span>
                    : <p className="text-xs text-slate-500 line-clamp-1">{s.physicsTopics}</p>
                  }
                  <div className="mt-3 flex items-center gap-1 text-xs font-semibold text-sky-600 opacity-0 group-hover:opacity-100 transition-opacity">
                    <Sparkles size={11} /> Prepare for this test
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

      </div>
    </div>
  )
}
