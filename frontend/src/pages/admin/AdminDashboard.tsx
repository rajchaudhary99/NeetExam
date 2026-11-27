import { adminApi } from '@/api/admin'
import { questionsApi } from '@/api/questions'
import { testsApi } from '@/api/tests'
import { useAuth } from '@/context/AuthContext'
import { useQuery } from '@tanstack/react-query'
import {
  Activity, Atom, BookOpen, CheckCircle, ChevronRight,
  Dna, FileQuestion, PlusCircle, Users, XCircle, Zap
} from 'lucide-react'
import { Link } from 'react-router-dom'

function getGreeting() {
  const h = new Date().getHours()
  if (h < 12) return 'Good morning'
  if (h < 17) return 'Good afternoon'
  return 'Good evening'
}

const SUBJECT_CONFIG = [
  { name: 'Physics',   icon: Zap,  bar: 'bg-sky-500',     badge: 'bg-sky-50 text-sky-700',       idx: 0 },
  { name: 'Chemistry', icon: Atom, bar: 'bg-emerald-500', badge: 'bg-emerald-50 text-emerald-700', idx: 1 },
  { name: 'Biology',   icon: Dna,  bar: 'bg-rose-500',    badge: 'bg-rose-50 text-rose-700',       idx: 2 },
]

export default function AdminDashboard() {
  const { user } = useAuth()

  const { data: questions } = useQuery({ queryKey: ['questions'],      queryFn: () => questionsApi.list().then(r => r.data) })
  const { data: tests }     = useQuery({ queryKey: ['tests'],          queryFn: () => testsApi.list().then(r => r.data) })
  const { data: users = [] }= useQuery({ queryKey: ['admin-users'],    queryFn: () => adminApi.getUsers().then(r => r.data) })
  const { data: attempts = [] } = useQuery({ queryKey: ['admin-attempts'], queryFn: () => adminApi.getAttempts().then(r => r.data) })

  const avgScore = attempts.length
    ? Math.round(attempts.reduce((s, a) => s + a.percentage, 0) / attempts.length) : 0

  const recentAttempts = attempts.slice(0, 6)
  const recentTests = tests?.slice(0, 5) ?? []

  // Activity: attempts per day last 7 days
  const today = new Date(); today.setHours(0,0,0,0)
  const activityDays = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(today); d.setDate(d.getDate() - (6 - i))
    const label = d.toLocaleDateString('en-IN', { weekday: 'short' })
    const count = attempts.filter(a => {
      const ad = new Date(a.submittedAt); ad.setHours(0,0,0,0)
      return ad.getTime() === d.getTime()
    }).length
    return { label, count }
  })
  const maxActivity = Math.max(...activityDays.map(d => d.count), 1)

  return (
    <div className="min-h-full bg-slate-50">

      {/* Hero */}
      <div className="relative overflow-hidden bg-gradient-to-br from-violet-700 via-violet-600 to-indigo-500 px-6 pt-6 pb-14 text-white">
        <div className="pointer-events-none absolute -top-12 -right-12 h-56 w-56 rounded-full bg-white/10 blur-3xl" />
        <div className="pointer-events-none absolute bottom-0 left-1/3 h-32 w-32 rounded-full bg-white/10 blur-2xl" />
        <div className="relative flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-violet-200 uppercase tracking-widest">{getGreeting()} 👋</p>
            <h1 className="mt-1 text-2xl font-bold text-white">{user?.name}</h1>
            <p className="mt-1 text-sm text-violet-200">Here's what's happening on your platform today.</p>
          </div>
          <Link to="/admin/questions"
            className="shrink-0 flex items-center gap-2 rounded-xl bg-white/20 border border-white/20 px-4 py-2 text-sm font-semibold text-white hover:bg-white/30 transition">
            <PlusCircle size={14} /> Add Questions
          </Link>
        </div>
      </div>

      {/* Stat cards overlap */}
      <div className="relative z-10 -mt-8 px-6">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { label: 'Questions',  value: questions?.length ?? 0, icon: FileQuestion, from: 'from-violet-500', to: 'to-indigo-600', to_: '/admin/questions' },
            { label: 'Mock Tests', value: tests?.length ?? 0,     icon: BookOpen,     from: 'from-sky-500',    to: 'to-sky-700',    to_: '/admin/tests' },
            { label: 'Students',   value: users.length,           icon: Users,        from: 'from-emerald-500',to: 'to-teal-600',   to_: '/admin/users' },
            { label: 'Avg Score',  value: `${avgScore}%`,         icon: Activity,     from: 'from-amber-500',  to: 'to-orange-500', to_: '/admin/tests' },
          ].map(({ label, value, icon: Icon, from, to, to_ }) => (
            <Link key={label} to={to_} className="rounded-2xl bg-white border border-slate-100 p-4 shadow-sm hover:shadow-md transition">
              <div className={`mb-2 inline-flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br ${from} ${to}`}>
                <Icon size={14} className="text-white" />
              </div>
              <p className="text-2xl font-black text-gray-900">{value}</p>
              <p className="text-xs font-medium text-slate-400 mt-0.5">{label}</p>
            </Link>
          ))}
        </div>
      </div>

      <div className="px-6 py-5 space-y-5">

        {/* Activity bar chart + Subject breakdown */}
        <div className="grid gap-5 lg:grid-cols-5">

          {/* 7-day activity */}
          <div className="lg:col-span-3 rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="font-bold text-gray-900">Test Activity</h2>
                <p className="text-xs text-slate-400 mt-0.5">Attempts submitted last 7 days</p>
              </div>
              <span className="rounded-full bg-violet-50 border border-violet-100 px-2.5 py-1 text-xs font-semibold text-violet-700">
                {attempts.length} total
              </span>
            </div>
            <div className="flex items-end gap-2 h-28">
              {activityDays.map((d, i) => (
                <div key={i} className="flex flex-1 flex-col items-center gap-1">
                  <span className="text-[10px] font-bold text-slate-500">{d.count > 0 ? d.count : ''}</span>
                  <div className="w-full rounded-t-lg transition-all duration-500"
                    style={{
                      height: `${Math.max(8, (d.count / maxActivity) * 88)}px`,
                      background: d.count > 0
                        ? 'linear-gradient(to top, #7c3aed, #6366f1)'
                        : '#f1f5f9'
                    }} />
                  <span className="text-[10px] text-slate-400">{d.label}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Subject breakdown */}
          <div className="lg:col-span-2 rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
            <h2 className="font-bold text-gray-900 mb-1">Question Bank</h2>
            <p className="text-xs text-slate-400 mb-4">By subject</p>
            {questions?.length ? (
              <div className="space-y-4">
                {SUBJECT_CONFIG.map(s => {
                  const count = questions.filter(q => Number(q.subject) === s.idx).length
                  const pct = Math.round((count / questions.length) * 100)
                  return (
                    <div key={s.name}>
                      <div className="flex items-center justify-between mb-1.5">
                        <div className="flex items-center gap-2">
                          <s.icon size={13} className="text-slate-500" />
                          <span className="text-xs font-semibold text-gray-700">{s.name}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-gray-700">{count}</span>
                          <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${s.badge}`}>{pct}%</span>
                        </div>
                      </div>
                      <div className="h-2 w-full rounded-full bg-slate-100">
                        <div className={`h-full rounded-full ${s.bar} transition-all duration-700`} style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  )
                })}
              </div>
            ) : (
              <div className="flex h-24 items-center justify-center rounded-xl bg-slate-50">
                <p className="text-xs text-slate-400">No questions yet</p>
              </div>
            )}
          </div>
        </div>

        {/* Recent attempts + Recent tests */}
        <div className="grid gap-5 lg:grid-cols-2">

          {/* Recent attempts */}
          <div className="rounded-2xl border border-slate-100 bg-white shadow-sm">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
              <div>
                <h2 className="text-sm font-bold text-gray-900">Recent Attempts</h2>
                <p className="text-xs text-slate-400">Latest student submissions</p>
              </div>
              <Link to="/admin/tests" className="flex items-center gap-1 text-xs font-medium text-violet-600 hover:underline">
                All <ChevronRight size={12} />
              </Link>
            </div>
            {recentAttempts.length === 0 ? (
              <div className="flex h-32 items-center justify-center text-sm text-slate-400">No attempts yet</div>
            ) : (
              <div className="divide-y divide-slate-50">
                {recentAttempts.map(a => (
                  <div key={a.attemptId} className="flex items-center gap-3 px-5 py-3 hover:bg-slate-50 transition-colors">
                    <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white ${
                      a.percentage >= 70 ? 'bg-emerald-500' : a.percentage >= 40 ? 'bg-amber-500' : 'bg-red-400'
                    }`}>
                      {a.studentName.split(' ').map((w: string) => w[0]).slice(0,2).join('').toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold text-gray-900 truncate">{a.studentName}</p>
                      <p className="text-[10px] text-slate-400 truncate">{a.testTitle}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className={`text-sm font-black ${a.percentage >= 70 ? 'text-emerald-600' : a.percentage >= 40 ? 'text-amber-600' : 'text-red-500'}`}>
                        {Math.round(a.percentage)}%
                      </p>
                      <div className="flex items-center gap-1.5 text-[10px] justify-end">
                        <span className="flex items-center gap-0.5 text-emerald-600"><CheckCircle size={9}/>{a.correctCount}</span>
                        <span className="flex items-center gap-0.5 text-red-500"><XCircle size={9}/>{a.incorrectCount}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Recent tests */}
          <div className="rounded-2xl border border-slate-100 bg-white shadow-sm">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
              <div>
                <h2 className="text-sm font-bold text-gray-900">Recent Tests</h2>
                <p className="text-xs text-slate-400">Latest generated mock tests</p>
              </div>
              <Link to="/admin/tests" className="flex items-center gap-1 text-xs font-medium text-violet-600 hover:underline">
                All <ChevronRight size={12} />
              </Link>
            </div>
            {recentTests.length === 0 ? (
              <div className="flex h-32 items-center justify-center text-sm text-slate-400">No tests yet</div>
            ) : (
              <div className="divide-y divide-slate-50">
                {recentTests.map(t => (
                  <div key={t.id} className="flex items-center gap-3 px-5 py-3 hover:bg-slate-50 transition-colors">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-violet-50 border border-violet-100">
                      <BookOpen size={13} className="text-violet-600" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold text-gray-900 truncate">{t.title}</p>
                      <p className="text-[10px] text-slate-400">{t.questions.length} Qs · {t.durationMinutes} min</p>
                    </div>
                    <span className="text-[10px] text-slate-400 shrink-0">
                      {new Date(t.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Quick links */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { label: 'Add Questions',  desc: 'Upload to question bank', icon: PlusCircle, color: 'text-violet-600', bg: 'bg-violet-50', border: 'border-violet-100', to: '/admin/questions' },
            { label: 'View Students',  desc: 'Manage accounts',         icon: Users,      color: 'text-sky-600',    bg: 'bg-sky-50',    border: 'border-sky-100',    to: '/admin/users' },
            { label: 'Mock Tests',     desc: 'All student tests',       icon: BookOpen,   color: 'text-emerald-600',bg: 'bg-emerald-50',border: 'border-emerald-100',to: '/admin/tests' },
            { label: 'AIATS Schedule', desc: 'Manage exam dates',       icon: Activity,   color: 'text-amber-600',  bg: 'bg-amber-50',  border: 'border-amber-100',  to: '/admin/schedule' },
          ].map(({ label, desc, icon: Icon, color, bg, border, to }) => (
            <Link key={label} to={to}
              className={`group flex flex-col gap-3 rounded-2xl border ${border} ${bg} p-4 transition hover:shadow-md hover:scale-[1.02] active:scale-[0.98]`}>
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white shadow-sm">
                <Icon size={16} className={color} />
              </div>
              <div>
                <p className={`text-sm font-bold ${color}`}>{label}</p>
                <p className="text-xs text-slate-400 mt-0.5">{desc}</p>
              </div>
            </Link>
          ))}
        </div>

      </div>
    </div>
  )
}
