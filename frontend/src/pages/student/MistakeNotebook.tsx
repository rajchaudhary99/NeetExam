import { mistakesApi } from '@/api/learning'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { BookOpen, CheckCircle2, Circle, Trash2, Brain, FlaskConical, Calculator } from 'lucide-react'
import { useState } from 'react'

const SUBJECT_LABELS: Record<number, string> = { 0: 'Physics', 1: 'Chemistry', 2: 'Biology' }
const SUBJECT_COLORS: Record<number, string> = {
  0: 'bg-sky-50 text-sky-700 border-sky-100',
  1: 'bg-emerald-50 text-emerald-700 border-emerald-100',
  2: 'bg-rose-50 text-rose-700 border-rose-100',
}
const CATEGORY_COLORS: Record<string, string> = {
  Conceptual:      'bg-sky-50 text-sky-700 border-sky-100',
  Formula:         'bg-sky-50 text-sky-700 border-sky-100',
  Calculation:     'bg-amber-50 text-amber-700 border-amber-100',
  Interpretation:  'bg-cyan-50 text-cyan-700 border-cyan-100',
  TimeManagement:  'bg-orange-50 text-orange-700 border-orange-100',
}

export default function MistakeNotebook() {
  const qc = useQueryClient()
  const [showResolved, setShowResolved] = useState(false)
  const [expandedId, setExpandedId] = useState<string | null>(null)

  const { data: mistakes = [], isLoading } = useQuery({
    queryKey: ['mistakes', showResolved],
    queryFn: () => mistakesApi.list(showResolved ? undefined : false).then(r => r.data),
  })

  const { data: allMistakes = [] } = useQuery({
    queryKey: ['mistakes', 'all'],
    queryFn: () => mistakesApi.list(undefined).then(r => r.data),
  })

  const totalCount = (allMistakes as any[]).length
  const resolvedCount = (allMistakes as any[]).filter((m: any) => m.isResolved).length
  const unresolvedCount = totalCount - resolvedCount

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => mistakesApi.update(id, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['mistakes'] }),
  })
  const deleteMutation = useMutation({
    mutationFn: (id: string) => mistakesApi.delete(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['mistakes'] }),
  })

  return (
    <div className="min-h-full bg-slate-50">
      {/* Hero */}
      <div className="relative overflow-hidden bg-gradient-to-br from-sky-700 via-sky-600 to-sky-500 px-5 pt-6 pb-16 sm:px-8 sm:pt-8">
        <div className="pointer-events-none absolute -top-16 -right-16 h-64 w-64 rounded-full bg-white/10 blur-3xl" />
        <div className="relative">
          <p className="text-xs font-medium text-sky-100/80 uppercase tracking-wide">Review</p>
          <h1 className="mt-1 text-2xl font-bold text-white sm:text-3xl">Mistake Notebook</h1>
          <p className="mt-1.5 text-sm text-sky-100/70">Learn from your incorrect answers</p>
        </div>
        <div className="relative mt-5 flex gap-5">
          {[
            { label: 'Total',      value: totalCount },
            { label: 'Unresolved', value: unresolvedCount },
            { label: 'Resolved',   value: resolvedCount },
          ].map(({ label, value }) => (
            <div key={label} className="text-center">
              <p className="text-lg font-bold text-white">{value}</p>
              <p className="text-xs text-sky-100/70">{label}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Stats overlap */}
      <div className="relative z-10 -mt-8 px-4 sm:px-8">
        <div className="grid grid-cols-3 gap-3">
          {([
            { label: 'Conceptual',  Icon: Brain,         accent: 'bg-sky-500',    iconBg: 'bg-sky-50',    iconColor: 'text-sky-500',    bar: 'bg-sky-400',    count: (allMistakes as any[]).filter(m => m.category === 'Conceptual').length },
            { label: 'Formula',     Icon: FlaskConical,  accent: 'bg-violet-500', iconBg: 'bg-violet-50', iconColor: 'text-violet-500', bar: 'bg-violet-400', count: (allMistakes as any[]).filter(m => m.category === 'Formula').length },
            { label: 'Calculation', Icon: Calculator,    accent: 'bg-amber-500',  iconBg: 'bg-amber-50',  iconColor: 'text-amber-500',  bar: 'bg-amber-400',  count: (allMistakes as any[]).filter(m => m.category === 'Calculation').length },
          ] as const).map(({ label, Icon, accent, iconBg, iconColor, bar, count }) => {
            const total = (allMistakes as any[]).length
            const pct = total > 0 ? Math.round((count / total) * 100) : 0
            return (
              <div key={label} className="rounded-2xl bg-white border border-slate-100 shadow-sm overflow-hidden">
                <div className={`h-1 w-full ${accent}`} />
                <div className="flex items-center gap-3 px-3 py-3">
                  <div className={`shrink-0 inline-flex h-9 w-9 items-center justify-center rounded-xl ${iconBg}`}>
                    <Icon size={16} className={iconColor} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-baseline gap-1.5">
                      <p className="text-lg font-bold text-gray-900 leading-none">{count}</p>
                      <p className="text-[10px] text-slate-400">{pct}%</p>
                    </div>
                    <p className="mt-0.5 text-xs font-medium text-slate-500 truncate">{label}</p>
                    <div className="mt-1.5 h-1 w-full rounded-full bg-slate-100">
                      <div className={`h-1 rounded-full ${bar} transition-all duration-500`} style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      <div className="px-4 py-5 space-y-4 sm:px-8 sm:py-6">
        {/* Filter */}
        <div className="flex items-center gap-2">
          <button onClick={() => setShowResolved(false)}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
              !showResolved ? 'bg-sky-600 text-white shadow-sm' : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}>
            Unresolved
          </button>
          <button onClick={() => setShowResolved(true)}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
              showResolved ? 'bg-slate-700 text-white' : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}>
            All
          </button>
        </div>

        {isLoading ? (
          <div className="flex h-32 items-center justify-center">
            <div className="h-6 w-6 animate-spin rounded-full border-2 border-sky-600 border-t-transparent" />
          </div>
        ) : (mistakes as any[]).length === 0 ? (
          <div className="flex h-48 flex-col items-center justify-center gap-2 rounded-2xl border border-slate-100 bg-white text-sky-100/70">
            <BookOpen size={32} className="text-slate-300" />
            <p className="text-sm">No mistakes yet — keep practicing!</p>
          </div>
        ) : (
          <div className="space-y-3">
            {(mistakes as any[]).map(m => (
              <div key={m.id} className={`rounded-2xl border bg-white shadow-sm transition-all ${
                m.isResolved ? 'border-emerald-100 opacity-75' : 'border-slate-100 hover:border-sky-100'
              }`}>
                <div className="flex items-start gap-3 p-4 cursor-pointer sm:p-5"
                  onClick={() => setExpandedId(expandedId === m.id ? null : m.id)}>
                  <button onClick={e => { e.stopPropagation(); updateMutation.mutate({ id: m.id, data: { isResolved: !m.isResolved } }) }}
                    className="mt-0.5 shrink-0">
                    {m.isResolved
                      ? <CheckCircle2 size={20} className="text-emerald-500" />
                      : <Circle size={20} className="text-slate-300 hover:text-emerald-400 transition-colors" />
                    }
                  </button>
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5 mb-1.5">
                      <span className={`rounded-md border px-2 py-0.5 text-xs font-medium ${SUBJECT_COLORS[m.question.subject] ?? 'bg-slate-100 text-slate-600 border-slate-200'}`}>
                        {SUBJECT_LABELS[m.question.subject] ?? m.question.subject}
                      </span>
                      <span className="rounded-md border border-slate-100 bg-slate-50 px-2 py-0.5 text-xs text-slate-500">
                        {m.question.chapter}
                      </span>
                      <span className={`rounded-full border px-2 py-0.5 text-xs font-semibold ${CATEGORY_COLORS[m.category] ?? 'bg-slate-100 text-slate-600 border-slate-200'}`}>
                        {m.category}
                      </span>
                    </div>
                    <p className="text-sm text-gray-700 line-clamp-2 leading-snug">{m.question.text}</p>
                  </div>
                  <button onClick={e => { e.stopPropagation(); deleteMutation.mutate(m.id) }}
                    className="shrink-0 text-slate-300 hover:text-red-400 transition-colors">
                    <Trash2 size={15} />
                  </button>
                </div>

                {expandedId === m.id && (
                  <div className="border-t border-slate-100 p-4 space-y-4 sm:p-5">
                    {/* Options */}
                    <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                      {m.question.options.map((opt: string, oi: number) => (
                        <div key={oi} className={`rounded-xl px-3 py-2 text-xs border ${
                          oi === m.question.correctOption
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-800 font-medium'
                            : oi === m.givenAnswer
                            ? 'bg-red-50 border-red-200 text-red-700'
                            : 'bg-slate-50 border-slate-100 text-slate-500'
                        }`}>
                          <span className="font-semibold">{['A','B','C','D'][oi]}.</span> {opt}
                          {oi === m.question.correctOption && <span className="ml-1 text-emerald-600">✓</span>}
                          {oi === m.givenAnswer && oi !== m.question.correctOption && <span className="ml-1 text-red-500">✗</span>}
                        </div>
                      ))}
                    </div>

                    {m.question.explanation && (
                      <div className="flex gap-2.5 rounded-xl bg-sky-50 border border-sky-100 px-3 py-2.5">
                        <span className="text-base shrink-0">💡</span>
                        <p className="text-xs text-sky-800 leading-relaxed">{m.question.explanation}</p>
                      </div>
                    )}

                    {/* Note */}
                    <div>
                      <p className="text-xs font-semibold text-slate-500 mb-1.5 uppercase tracking-wide">Personal Note</p>
                      <textarea
                        defaultValue={m.personalNote ?? ''}
                        onBlur={e => updateMutation.mutate({ id: m.id, data: { personalNote: e.target.value } })}
                        placeholder="Add your note about this mistake…"
                        rows={2}
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-gray-700 focus:border-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-400/20 resize-none"
                      />
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
