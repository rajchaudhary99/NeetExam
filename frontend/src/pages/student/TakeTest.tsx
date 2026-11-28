import { testsApi } from '@/api/tests'
import { useMutation, useQuery } from '@tanstack/react-query'
import {
  AlertCircle, Bookmark, BookmarkCheck, ChevronLeft,
  ChevronRight, Clock, Grid3X3, RotateCcw, Send, X
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'

const LABELS = ['A', 'B', 'C', 'D']

// Question palette status
type QStatus = 'not-visited' | 'answered' | 'not-answered' | 'marked' | 'answered-marked'

const STATUS_STYLE: Record<QStatus, string> = {
  'not-visited':     'bg-slate-100 text-slate-500 border border-slate-200',
  'answered':        'bg-emerald-500 text-white border border-emerald-600',
  'not-answered':    'bg-red-400 text-white border border-red-500',
  'marked':          'bg-sky-500 text-white border border-sky-600',
  'answered-marked': 'bg-sky-500 text-white border border-sky-600',
}

export default function TakeTest() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()

  const [answers, setAnswers] = useState<Record<string, number>>(() => {
    try { return JSON.parse(localStorage.getItem(`test-answers-${id}`) ?? '{}') } catch { return {} }
  })
  const [mcqAnswers, setMcqAnswers] = useState<Record<string, number[]>>(() => {
    try { return JSON.parse(localStorage.getItem(`test-mcq-${id}`) ?? '{}') } catch { return {} }
  })
  const [markedForReview, setMarkedForReview] = useState<Set<string>>(() => {
    try { return new Set(JSON.parse(localStorage.getItem(`test-marked-${id}`) ?? '[]')) } catch { return new Set() }
  })
  const [visited, setVisited] = useState<Set<string>>(new Set())
  const [current, setCurrent] = useState(() => {
    const saved = localStorage.getItem(`test-current-${id}`)
    return saved ? parseInt(saved, 10) : 0
  })
  const [timeLeft, setTimeLeft] = useState<number | null>(null)
  const [showConfirm, setShowConfirm] = useState(false)
  const [showPalette, setShowPalette] = useState(false)

  // Autosave to localStorage
  useEffect(() => { if (id) localStorage.setItem(`test-answers-${id}`, JSON.stringify(answers)) }, [answers, id])
  useEffect(() => { if (id) localStorage.setItem(`test-mcq-${id}`, JSON.stringify(mcqAnswers)) }, [mcqAnswers, id])
  useEffect(() => { if (id) localStorage.setItem(`test-marked-${id}`, JSON.stringify([...markedForReview])) }, [markedForReview, id])
  useEffect(() => { if (id) localStorage.setItem(`test-current-${id}`, String(current)) }, [current, id])

  const clearAutosave = () => {
    localStorage.removeItem(`test-answers-${id}`)
    localStorage.removeItem(`test-mcq-${id}`)
    localStorage.removeItem(`test-marked-${id}`)
    localStorage.removeItem(`test-current-${id}`)
  }

  // Per-question timing
  const startedAtRef = useRef<string>(new Date().toISOString())
  const questionTimings = useRef<Record<string, number>>({})
  const questionStartRef = useRef<number>(Date.now())

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const { data: test, isLoading } = useQuery({
    queryKey: ['test', id],
    queryFn: () => testsApi.get(id!).then(r => r.data),
    enabled: !!id,
  })

  useEffect(() => {
    if (test) {
      setTimeLeft(test.durationMinutes * 60)
      startedAtRef.current = new Date().toISOString()
      // Mark first question as visited
      setVisited(new Set([test.questions[0].id]))
    }
  }, [test])

  useEffect(() => {
    if (timeLeft === null) return
    if (timeLeft <= 0) { doSubmit(); return }
    timerRef.current = setInterval(() => setTimeLeft(t => (t ?? 1) - 1), 1000)
    return () => { if (timerRef.current) clearInterval(timerRef.current) }
  }, [timeLeft])

  // Track time spent on current question
  const handleNavigate = (newIndex: number) => {
    if (!test) return
    const currentQ = test.questions[current]
    const elapsed = Math.round((Date.now() - questionStartRef.current) / 1000)
    questionTimings.current[currentQ.id] = (questionTimings.current[currentQ.id] ?? 0) + elapsed
    questionStartRef.current = Date.now()

    setCurrent(newIndex)
    setVisited(prev => new Set([...prev, test.questions[newIndex].id]))
  }

  const submitMutation = useMutation({
    mutationFn: () => {
      // Record time for current question before submit
      if (test) {
        const currentQ = test.questions[current]
        const elapsed = Math.round((Date.now() - questionStartRef.current) / 1000)
        questionTimings.current[currentQ.id] = (questionTimings.current[currentQ.id] ?? 0) + elapsed
      }
      return testsApi.submit(id!, {
        answers,
        mcqAnswers,
        markedForReview: [...markedForReview],
        questionTimings: questionTimings.current,
        startedAt: startedAtRef.current,
      }).then(r => r.data)
    },
    onSuccess: (result) => { clearAutosave(); navigate(`/student/tests/${id}/result`, { state: { result } }) },
  })

  function doSubmit() {
    if (timerRef.current) clearInterval(timerRef.current)
    submitMutation.mutate()
  }

  if (isLoading || !test) return (
    <div className="flex h-screen items-center justify-center bg-slate-50">
      <div className="text-center">
        <div className="mx-auto mb-3 h-8 w-8 animate-spin rounded-full border-2 border-sky-600 border-t-transparent" />
        <p className="text-sm text-slate-500">Loading test…</p>
      </div>
    </div>
  )

  const question = test.questions[current]
  const mins = Math.floor((timeLeft ?? 0) / 60).toString().padStart(2, '0')
  const secs = ((timeLeft ?? 0) % 60).toString().padStart(2, '0')
  const answered = Object.keys(answers).length + Object.keys(mcqAnswers).filter(k => mcqAnswers[k].length > 0).length
  const isLowTime = (timeLeft ?? 999) < 60
  const isMarked = markedForReview.has(question.id)

  function getStatus(qId: string): QStatus {
    const q = test?.questions.find(q => q.id === qId)!
    const isAns = q.questionType === 'MCQ'
      ? (mcqAnswers[qId]?.length ?? 0) > 0
      : answers[qId] !== undefined
    const isMrk = markedForReview.has(qId)
    const isVis = visited.has(qId)
    if (isAns && isMrk) return 'answered-marked'
    if (isAns) return 'answered'
    if (isMrk) return 'marked'
    if (isVis) return 'not-answered'
    return 'not-visited'
  }

  function toggleMark() {
    setMarkedForReview(prev => {
      const next = new Set(prev)
      if (next.has(question.id)) next.delete(question.id)
      else next.add(question.id)
      return next
    })
  }

  function clearAnswer() {
    if (question.questionType === 'MCQ') {
      setMcqAnswers(prev => { const next = { ...prev }; delete next[question.id]; return next })
    } else {
      setAnswers(prev => {
        const next = { ...prev }
        delete next[question.id]
        return next
      })
    }
  }

  function toggleMcqOption(optIdx: number) {
    setMcqAnswers(prev => {
      const current = prev[question.id] ?? []
      const next = current.includes(optIdx)
        ? current.filter(i => i !== optIdx)
        : [...current, optIdx]
      return { ...prev, [question.id]: next }
    })
  }

  return (
    <div className="flex h-screen flex-col bg-slate-50">
      {/* Header */}
      <header className="flex items-center justify-between border-b border-slate-200 bg-white px-5 py-3 shadow-sm">
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-gray-900">{test.title}</p>
          <div className="mt-1 flex items-center gap-3">
            <div className="h-1.5 w-32 overflow-hidden rounded-full bg-slate-100">
              <div className="h-full rounded-full bg-sky-500 transition-all"
                style={{ width: `${(answered / test.questions.length) * 100}%` }} />
            </div>
            <span className="text-xs text-slate-400">{answered}/{test.questions.length} answered</span>
          </div>
        </div>

        <div className={`mx-4 flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold tabular-nums ${
          isLowTime ? 'bg-red-50 text-red-600 animate-pulse' : 'bg-sky-50 text-sky-700'
        }`}>
          <Clock size={15} />
          {mins}:{secs}
        </div>

        <div className="flex items-center gap-2">
          <button onClick={() => setShowPalette(true)}
            className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-600 shadow-sm transition hover:bg-slate-50 lg:hidden">
            <Grid3X3 size={14} />
            <span className="text-xs">{answered}/{test.questions.length}</span>
          </button>
          <button onClick={() => setShowConfirm(true)} disabled={submitMutation.isPending}
            className="flex items-center gap-2 rounded-xl bg-sky-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-sky-700 disabled:opacity-60">
            <Send size={14} />
            <span className="hidden sm:inline">{submitMutation.isPending ? 'Submitting…' : 'Submit'}</span>
            <span className="sm:hidden">{submitMutation.isPending ? '…' : 'Submit'}</span>
          </button>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        {/* Main Question Area */}
        <div className="flex flex-1 flex-col overflow-y-auto p-4 lg:p-5">
          <div className="mx-auto w-full max-w-2xl">
            {/* Question card */}
            <div className="mb-5 rounded-2xl border border-slate-100 bg-white shadow-sm overflow-hidden">
              <div className="flex items-center justify-between border-b border-slate-50 bg-slate-50/80 px-5 py-3">
                <div className="flex items-center gap-2">
                  <span className="rounded-lg bg-sky-100 px-2.5 py-1 text-xs font-bold text-sky-700">
                    Q {current + 1}
                  </span>
                  <span className="text-xs text-slate-400">of {test.questions.length}</span>
                  <span className="rounded-full bg-white border border-slate-200 px-2.5 py-0.5 text-xs text-slate-500 capitalize">
                    {question.chapter}
                  </span>
                  {question.questionType === 'MCQ' && (
                    <span className="rounded-full bg-amber-100 border border-amber-200 px-2.5 py-0.5 text-xs font-semibold text-amber-700">
                      MCQ
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  {answers[question.id] !== undefined && (
                    <button onClick={clearAnswer}
                      className="flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs text-slate-500 hover:bg-slate-50 transition-colors">
                      <X size={11} /> Clear
                    </button>
                  )}
                  <button onClick={toggleMark}
                    className={`flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                      isMarked
                        ? 'bg-sky-100 text-sky-700 border border-sky-200'
                        : 'border border-slate-200 text-slate-500 hover:bg-slate-50'
                    }`}>
                    {isMarked ? <BookmarkCheck size={11} /> : <Bookmark size={11} />}
                    {isMarked ? 'Marked' : 'Mark'}
                  </button>
                </div>
              </div>
              <div className="p-5">
                <p className="text-base font-medium leading-relaxed text-gray-800">{question.text}</p>
                {question.questionType === 'MCQ' && (
                  <p className="mt-2 text-xs text-amber-600 font-medium">⚠️ One or more options may be correct. Select all that apply.</p>
                )}
              </div>
            </div>

            {/* Options */}
            <div className="space-y-3 mb-5">
              {question.questionType === 'MCQ' ? (
                question.options.map((opt, i) => {
                  const selected = (mcqAnswers[question.id] ?? []).includes(i)
                  return (
                    <button key={i}
                      onClick={() => toggleMcqOption(i)}
                      className={`group flex w-full items-center gap-4 rounded-2xl border-2 p-4 text-left transition-all duration-150 ${
                        selected
                          ? 'border-amber-400 bg-amber-50 shadow-sm'
                          : 'border-slate-100 bg-white hover:border-amber-200 hover:bg-amber-50/40'
                      }`}>
                      <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-sm font-bold transition-colors border-2 ${
                        selected
                          ? 'bg-amber-500 border-amber-500 text-white'
                          : 'bg-slate-100 border-slate-200 text-slate-600 group-hover:bg-amber-100 group-hover:text-amber-700'
                      }`}>
                        {selected ? '✓' : LABELS[i]}
                      </span>
                      <span className={`text-sm font-medium ${selected ? 'text-amber-800' : 'text-gray-700'}`}>
                        {opt}
                      </span>
                    </button>
                  )
                })
              ) : (
                question.options.map((opt, i) => (
                  <button key={i}
                    onClick={() => setAnswers(prev => ({ ...prev, [question.id]: i }))}
                    className={`group flex w-full items-center gap-4 rounded-2xl border-2 p-4 text-left transition-all duration-150 ${
                      answers[question.id] === i
                        ? 'border-sky-500 bg-sky-50 shadow-sm'
                        : 'border-slate-100 bg-white hover:border-sky-200 hover:bg-sky-50/40'
                    }`}>
                    <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-sm font-bold transition-colors ${
                      answers[question.id] === i
                        ? 'bg-sky-600 text-white'
                        : 'bg-slate-100 text-slate-600 group-hover:bg-sky-100 group-hover:text-sky-700'
                    }`}>
                      {LABELS[i]}
                    </span>
                    <span className={`text-sm font-medium ${answers[question.id] === i ? 'text-sky-800' : 'text-gray-700'}`}>
                      {opt}
                    </span>
                  </button>
                ))
              )}
            </div>

            {/* Navigation */}
            <div className="flex items-center justify-between">
              <button onClick={() => handleNavigate(Math.max(0, current - 1))} disabled={current === 0}
                className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-600 shadow-sm transition hover:bg-slate-50 disabled:opacity-40">
                <ChevronLeft size={16} /> Previous
              </button>
              <span className="text-xs text-slate-400">{current + 1} / {test.questions.length}</span>
              <button onClick={() => handleNavigate(Math.min(test.questions.length - 1, current + 1))}
                disabled={current === test.questions.length - 1}
                className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-600 shadow-sm transition hover:bg-slate-50 disabled:opacity-40">
                Next <ChevronRight size={16} />
              </button>
            </div>
          </div>
        </div>

        {/* Question Palette — desktop sidebar */}
        <div className="hidden lg:flex w-56 shrink-0 overflow-y-auto border-l border-slate-100 bg-white p-4 flex-col">
          <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-400">Question Palette</p>
          <div className="grid grid-cols-4 gap-1.5 mb-5">
            {test.questions.map((q, i) => {
              const status = getStatus(q.id)
              const isCurrent = i === current
              return (
                <button key={q.id} onClick={() => handleNavigate(i)}
                  className={`rounded-lg py-2 text-xs font-semibold transition-all ${
                    isCurrent
                      ? 'ring-2 ring-sky-400 ring-offset-1 scale-110 shadow-sm ' + STATUS_STYLE[status]
                      : STATUS_STYLE[status]
                  }`}>
                  {i + 1}
                </button>
              )
            })}
          </div>

          {/* Legend */}
          <div className="space-y-1.5 border-t border-slate-100 pt-3">
            {[
              { color: 'bg-emerald-500', label: 'Answered' },
              { color: 'bg-red-400', label: 'Not answered' },
              { color: 'bg-sky-500', label: 'Marked for review' },
              { color: 'bg-sky-500', label: 'Answered + marked' },
              { color: 'bg-slate-200', label: 'Not visited' },
            ].map(({ color, label }) => (
              <div key={label} className="flex items-center gap-2 text-xs text-slate-500">
                <span className={`h-3 w-3 rounded ${color} shrink-0`} />
                {label}
              </div>
            ))}
          </div>

          {/* Summary counts */}
          <div className="mt-4 grid grid-cols-2 gap-1.5 border-t border-slate-100 pt-3">
            {[
              { label: 'Answered', value: Object.keys(answers).length, color: 'text-emerald-600' },
              { label: 'Marked', value: markedForReview.size, color: 'text-sky-600' },
              { label: 'Skipped', value: test.questions.length - answered, color: 'text-red-500' },
              { label: 'Total', value: test.questions.length, color: 'text-slate-600' },
            ].map(({ label, value, color }) => (
              <div key={label} className="rounded-lg bg-slate-50 p-2 text-center">
                <p className={`text-base font-bold ${color}`}>{value}</p>
                <p className="text-xs text-slate-400">{label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Mobile Palette Bottom Sheet */}
      {showPalette && (
        <div className="fixed inset-0 z-50 lg:hidden" onClick={() => setShowPalette(false)}>
          <div className="absolute inset-0 bg-black/40" />
          <div className="absolute bottom-0 left-0 right-0 rounded-t-2xl bg-white p-4 max-h-[70vh] overflow-y-auto"
            onClick={e => e.stopPropagation()}>
            <div className="mb-1 flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Question Palette</p>
              <button onClick={() => setShowPalette(false)} className="rounded-lg p-1 hover:bg-slate-100">
                <X size={16} className="text-slate-500" />
              </button>
            </div>
            <div className="grid grid-cols-5 gap-1.5 mb-4">
              {test.questions.map((q, i) => {
                const status = getStatus(q.id)
                const isCurrent = i === current
                return (
                  <button key={q.id} onClick={() => { handleNavigate(i); setShowPalette(false) }}
                    className={`rounded-lg py-2 text-xs font-semibold transition-all ${
                      isCurrent
                        ? 'ring-2 ring-sky-400 ring-offset-1 scale-110 shadow-sm ' + STATUS_STYLE[status]
                        : STATUS_STYLE[status]
                    }`}>
                    {i + 1}
                  </button>
                )
              })}
            </div>
            <div className="flex flex-wrap gap-x-4 gap-y-1.5 border-t border-slate-100 pt-3">
              {[
                { color: 'bg-emerald-500', label: 'Answered' },
                { color: 'bg-red-400', label: 'Not answered' },
                { color: 'bg-sky-500', label: 'Marked for review' },
                { color: 'bg-slate-200', label: 'Not visited' },
              ].map(({ color, label }) => (
                <div key={label} className="flex items-center gap-1.5 text-xs text-slate-500">
                  <span className={`h-3 w-3 rounded ${color} shrink-0`} />
                  {label}
                </div>
              ))}
            </div>
            <div className="mt-3 grid grid-cols-4 gap-1.5 border-t border-slate-100 pt-3">
              {[
                { label: 'Answered', value: Object.keys(answers).length, color: 'text-emerald-600' },
                { label: 'Marked', value: markedForReview.size, color: 'text-sky-600' },
                { label: 'Skipped', value: test.questions.length - answered, color: 'text-red-500' },
                { label: 'Total', value: test.questions.length, color: 'text-slate-600' },
              ].map(({ label, value, color }) => (
                <div key={label} className="rounded-lg bg-slate-50 p-2 text-center">
                  <p className={`text-base font-bold ${color}`}>{value}</p>
                  <p className="text-xs text-slate-400">{label}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Confirm Submit Modal */}
      {showConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
          <div className="animate-in scale-in duration-200 w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-50">
              <AlertCircle size={24} className="text-amber-500" />
            </div>
            <h3 className="text-lg font-bold text-gray-900">Submit Test?</h3>
            <p className="mt-2 text-sm text-gray-500">
              You've answered <strong className="text-gray-800">{answered}</strong> of{' '}
              <strong className="text-gray-800">{test.questions.length}</strong> questions.
            </p>
            {answered < test.questions.length && (
              <div className="mt-3 rounded-xl bg-amber-50 border border-amber-100 px-3 py-2.5 text-xs text-amber-700">
                ⚠️ {test.questions.length - answered} unanswered questions will be marked as skipped.
              </div>
            )}
            {markedForReview.size > 0 && (
              <div className="mt-2 rounded-xl bg-sky-50 border border-sky-100 px-3 py-2.5 text-xs text-sky-700">
                📌 {markedForReview.size} question{markedForReview.size > 1 ? 's' : ''} marked for review.
              </div>
            )}
            <div className="mt-5 flex gap-3">
              <button onClick={() => setShowConfirm(false)}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-slate-200 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50">
                <RotateCcw size={13} /> Continue
              </button>
              <button onClick={doSubmit}
                className="flex-1 rounded-xl bg-sky-600 py-2.5 text-sm font-semibold text-white hover:bg-sky-700">
                Submit
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
