import { practiceApi } from '@/api/learning'
import { useMutation } from '@tanstack/react-query'
import { Atom, CheckCircle, Dna, Loader2, RotateCcw, XCircle, Zap } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'

const SUBJECTS = [
  { label: 'Physics', value: 0, placeholder: 'e.g. Kinematics', icon: Zap, color: 'text-sky-600', bg: 'bg-sky-50', active: 'border-sky-500 bg-sky-50', btn: 'bg-sky-600 hover:bg-sky-700' },
  { label: 'Chemistry', value: 1, placeholder: 'e.g. Chemical Bonding', icon: Atom, color: 'text-emerald-600', bg: 'bg-emerald-50', active: 'border-emerald-500 bg-emerald-50', btn: 'bg-emerald-600 hover:bg-emerald-700' },
  { label: 'Biology', value: 2, placeholder: 'e.g. Cell Biology', icon: Dna, color: 'text-rose-600', bg: 'bg-rose-50', active: 'border-rose-500 bg-rose-50', btn: 'bg-rose-600 hover:bg-rose-700' },
]

const MODES = ['Learning', 'Practice', 'Timed'] as const
type Mode = typeof MODES[number]

export default function PracticeMode() {
  const navigate = useNavigate()
  const location = useLocation()
  const locState = location.state as { subject?: number; chapter?: string } | null

  const [subject, setSubject] = useState<0 | 1 | 2>((locState?.subject ?? 0) as 0 | 1 | 2)
  const [chapter, setChapter] = useState(locState?.chapter ?? '')
  const [count, setCount] = useState(10)
  const [mode, setMode] = useState<Mode>('Learning')
  const [questions, setQuestions] = useState<any[]>([])
  const [answers, setAnswers] = useState<Record<string, number>>({})
  const [mcqAnswers, setMcqAnswers] = useState<Record<string, number[]>>({})
  const [revealed, setRevealed] = useState<Record<string, boolean>>({})
  const [current, setCurrent] = useState(0)
  const [started, setStarted] = useState(false)
  const [finished, setFinished] = useState(false)
  const [timeLeft, setTimeLeft] = useState(0)
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const startTimeRef = useRef(Date.now())

  const generateMutation = useMutation({
    mutationFn: () => practiceApi.generate(subject, chapter || undefined, count).then(r => r.data),
    onSuccess: (data) => {
      setQuestions(data.questions)
      setAnswers({})
      setMcqAnswers({})
      setRevealed({})
      setCurrent(0)
      setFinished(false)
      setStarted(true)
      startTimeRef.current = Date.now()
      if (mode === 'Timed') {
        setTimeLeft(count * 60)
        timerRef.current = setInterval(() => setTimeLeft(t => { if (t <= 1) { clearInterval(timerRef.current!); handleFinish(); return 0 } return t - 1 }), 1000)
      }
    },
  })

  const submitMutation = useMutation({
    mutationFn: (data: any) => practiceApi.submit(data),
  })

  useEffect(() => () => { if (timerRef.current) clearInterval(timerRef.current) }, [])

  const handleAnswer = (qId: string, optIdx: number) => {
    if (answers[qId] !== undefined) return
    setAnswers(prev => ({ ...prev, [qId]: optIdx }))
    if (mode === 'Learning') setRevealed(prev => ({ ...prev, [qId]: true }))
  }

  const handleMcqToggle = (qId: string, optIdx: number) => {
    if (revealed[qId]) return
    setMcqAnswers(prev => {
      const cur = prev[qId] ?? []
      return { ...prev, [qId]: cur.includes(optIdx) ? cur.filter(i => i !== optIdx) : [...cur, optIdx] }
    })
  }

  const handleMcqConfirm = (qId: string) => {
    if (revealed[qId] || !(mcqAnswers[qId]?.length)) return
    setAnswers(prev => ({ ...prev, [qId]: mcqAnswers[qId][0] })) // mark as answered
    if (mode === 'Learning') setRevealed(prev => ({ ...prev, [qId]: true }))
  }

  const handleFinish = () => {
    if (timerRef.current) clearInterval(timerRef.current)
    setFinished(true)
    const correct = questions.filter(q => {
      if (q.questionType === 'MCQ') {
        const given = (mcqAnswers[q.id] ?? []).slice().sort()
        const expected = (q.correctOptions ?? []).slice().sort()
        return given.length === expected.length && given.every((v: number, i: number) => v === expected[i])
      }
      return answers[q.id] === q.correctOption
    }).length
    submitMutation.mutate({
      subject, chapter: chapter || undefined, mode,
      totalQuestions: questions.length,
      correctAnswers: correct,
      durationSeconds: Math.round((Date.now() - startTimeRef.current) / 1000),
      questionIds: questions.map((q: any) => q.id),
      answers,
    })
  }

  const s = SUBJECTS[subject]
  const q = questions[current]

  if (!started) return (
    <div className="min-h-full">
      <div className="bg-gradient-to-r from-sky-600 to-indigo-700 px-8 py-8 text-white">
        <h1 className="text-2xl font-bold">Practice Questions</h1>
        <p className="mt-1 text-sm text-sky-200">AI generates fresh questions for your selected topic</p>
      </div>
      <div className="p-6 max-w-2xl mx-auto space-y-5">
        {/* Subject */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="mb-4 font-semibold text-gray-900">Subject</h2>
          <div className="grid grid-cols-3 gap-3">
            {SUBJECTS.map(s => (
              <button key={s.value} onClick={() => setSubject(s.value as 0|1|2)}
                className={`flex flex-col items-center gap-2 rounded-2xl border-2 p-4 transition-all ${subject === s.value ? s.active : 'border-slate-200 hover:border-slate-300'}`}>
                <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${s.bg}`}><s.icon size={20} className={s.color} /></div>
                <span className={`text-xs font-semibold ${subject === s.value ? s.color : 'text-gray-700'}`}>{s.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Chapter + Mode + Count */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-gray-700">Chapter / Topic <span className="text-xs text-slate-400">(optional)</span></label>
            <input value={chapter} onChange={e => setChapter(e.target.value)} placeholder={s.placeholder}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm focus:border-sky-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-400/20" />
          </div>
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700">Practice Mode</label>
            <div className="flex gap-2">
              {MODES.map(m => (
                <button key={m} onClick={() => setMode(m)}
                  className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${mode === m ? 'bg-sky-600 text-white' : 'border border-slate-200 text-slate-600 hover:bg-slate-50'}`}>
                  {m}
                </button>
              ))}
            </div>
          </div>
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-sm font-medium text-gray-700">Questions</label>
              <span className="rounded-lg bg-sky-50 px-3 py-1 text-sm font-bold text-sky-700">{count}</span>
            </div>
            <input type="range" min={5} max={20} step={5} value={count} onChange={e => setCount(Number(e.target.value))}
              className="w-full h-2 rounded-full accent-sky-600 cursor-pointer" />
            <div className="mt-1 flex justify-between text-xs text-slate-400"><span>5</span><span>20</span></div>
          </div>
        </div>

        <button onClick={() => generateMutation.mutate()} disabled={generateMutation.isPending}
          className={`w-full rounded-xl py-3 text-sm font-semibold text-white shadow-sm transition ${s.btn} disabled:opacity-60`}>
          {generateMutation.isPending ? <span className="flex items-center justify-center gap-2"><Loader2 size={16} className="animate-spin" /> AI is generating questions…</span> : '🚀 Start Practice'}
        </button>
        {generateMutation.isError && <p className="text-sm text-red-500 text-center">Failed to generate. Check AI service is running.</p>}
      </div>
    </div>
  )

  if (finished) {
        const correct = questions.filter(q => {
          if (q.questionType === 'MCQ') {
            const given = (mcqAnswers[q.id] ?? []).slice().sort()
            const expected = (q.correctOptions ?? []).slice().sort()
            return given.length === expected.length && given.every((v: number, i: number) => v === expected[i])
          }
          return answers[q.id] === q.correctOption
        }).length
    const pct = Math.round((correct / questions.length) * 100)
    return (
      <div className="min-h-full bg-slate-50">
        <div className="bg-gradient-to-r from-sky-600 to-indigo-700 px-8 py-8 text-white">
          <h1 className="text-2xl font-bold">Practice Complete!</h1>
        </div>
        <div className="p-6 max-w-2xl mx-auto space-y-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm text-center">
            <p className={`text-5xl font-bold mb-2 ${pct >= 60 ? 'text-emerald-600' : 'text-red-500'}`}>{pct}%</p>
            <p className="text-slate-500">{correct} / {questions.length} correct</p>
            <div className="flex justify-center gap-3 mt-6">
              <button onClick={() => { setStarted(false); setFinished(false) }}
                className="flex items-center gap-2 rounded-xl bg-sky-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-sky-700">
                <RotateCcw size={14} /> Practice Again
              </button>
              <button onClick={() => navigate('/student')}
                className="rounded-xl border border-slate-200 px-6 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50">
                Dashboard
              </button>
            </div>
          </div>

          {/* Review */}
          <div className="space-y-3">
            {questions.map((q: any, i: number) => {
              const isMcq = q.questionType === 'MCQ'
              const givenMcq = mcqAnswers[q.id] ?? []
              const givenScq = answers[q.id]
              const isCorrect = isMcq
                ? givenMcq.slice().sort().join() === (q.correctOptions ?? []).slice().sort().join()
                : givenScq === q.correctOption
              return (
                <div key={q.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <div className="flex items-start gap-3 mb-3">
                    {isCorrect ? <CheckCircle size={18} className="text-emerald-500 shrink-0 mt-0.5" /> : <XCircle size={18} className="text-red-500 shrink-0 mt-0.5" />}
                    <p className="text-sm font-medium text-gray-800">Q{i+1}. {q.text}</p>
                    {isMcq && <span className="ml-auto shrink-0 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-700">MCQ</span>}
                  </div>
                  <div className="grid grid-cols-2 gap-1.5 ml-7">
                    {q.options.map((opt: string, oi: number) => {
                      const isCorrectOpt = isMcq ? (q.correctOptions ?? []).includes(oi) : oi === q.correctOption
                      const isGiven = isMcq ? givenMcq.includes(oi) : oi === givenScq
                      return (
                        <div key={oi} className={`rounded-lg px-3 py-1.5 text-xs ${
                          isCorrectOpt ? 'bg-emerald-50 border border-emerald-200 text-emerald-800 font-medium'
                          : isGiven && !isCorrectOpt ? 'bg-red-50 border border-red-200 text-red-700'
                          : 'bg-slate-50 border border-slate-100 text-slate-500'
                        }`}>{['A','B','C','D'][oi]}. {opt}</div>
                      )
                    })}
                  </div>
                  {q.explanation && <p className="mt-3 ml-7 text-xs text-sky-700 bg-sky-50 rounded-lg px-3 py-2">💡 {q.explanation}</p>}
                </div>
              )
            })}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-full bg-slate-50">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-white border-b border-slate-200 px-6 py-3 flex items-center justify-between shadow-sm">
        <div className="flex items-center gap-3">
          <span className="text-sm font-semibold text-gray-700">{mode} Mode</span>
          <span className="rounded-full bg-sky-100 px-3 py-0.5 text-xs font-semibold text-sky-700">{current + 1} / {questions.length}</span>
        </div>
        {mode === 'Timed' && (
          <span className={`text-sm font-bold ${timeLeft < 60 ? 'text-red-500' : 'text-slate-700'}`}>
            {Math.floor(timeLeft / 60)}:{String(timeLeft % 60).padStart(2, '0')}
          </span>
        )}
        <button onClick={handleFinish} className="rounded-xl bg-sky-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-sky-700">
          Finish
        </button>
      </div>

      <div className="p-6 max-w-2xl mx-auto space-y-4">
        {/* Question */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center gap-2 mb-3">
            <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600">Q{current + 1}</span>
            <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs text-slate-500">{q.chapter}</span>
          </div>
          <p className="text-sm font-medium text-gray-800 mb-5">{q.text}</p>
          {q.questionType === 'MCQ' && (
            <p className="mb-3 text-xs text-amber-600 font-medium">⚠️ One or more options may be correct. Select all that apply.</p>
          )}
          <div className="space-y-2">
            {q.options.map((opt: string, oi: number) => {
              if (q.questionType === 'MCQ') {
                const isSelected = (mcqAnswers[q.id] ?? []).includes(oi)
                const isCorrect = (q.correctOptions ?? []).includes(oi)
                const showResult = revealed[q.id]
                return (
                  <button key={oi} onClick={() => showResult ? undefined : handleMcqToggle(q.id, oi)}
                    className={`w-full flex items-center gap-3 rounded-xl border-2 px-4 py-3 text-sm text-left transition-all ${
                      showResult && isCorrect ? 'border-emerald-400 bg-emerald-50 text-emerald-800'
                      : showResult && isSelected && !isCorrect ? 'border-red-400 bg-red-50 text-red-700'
                      : isSelected ? 'border-amber-400 bg-amber-50 text-amber-800'
                      : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50 text-gray-700'
                    }`}>
                    <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-xs font-bold border-2 ${
                      showResult && isCorrect ? 'bg-emerald-200 border-emerald-400 text-emerald-800'
                      : showResult && isSelected && !isCorrect ? 'bg-red-200 border-red-400 text-red-700'
                      : isSelected ? 'bg-amber-400 border-amber-400 text-white'
                      : 'bg-slate-100 border-slate-200 text-slate-600'
                    }`}>{isSelected ? '✓' : ['A','B','C','D'][oi]}</span>
                    {opt}
                  </button>
                )
              }
              const isAnswered = answers[q.id] !== undefined
              const isSelected = answers[q.id] === oi
              const isCorrect = oi === q.correctOption
              const showResult = revealed[q.id] || (isAnswered && mode !== 'Practice')
              return (
                <button key={oi} onClick={() => handleAnswer(q.id, oi)} disabled={isAnswered}
                  className={`w-full flex items-center gap-3 rounded-xl border-2 px-4 py-3 text-sm text-left transition-all ${
                    showResult && isCorrect ? 'border-emerald-400 bg-emerald-50 text-emerald-800'
                    : showResult && isSelected && !isCorrect ? 'border-red-400 bg-red-50 text-red-700'
                    : isSelected ? 'border-sky-400 bg-sky-50 text-sky-800'
                    : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50 text-gray-700'
                  }`}>
                  <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-xs font-bold ${
                    showResult && isCorrect ? 'bg-emerald-200 text-emerald-800'
                    : showResult && isSelected && !isCorrect ? 'bg-red-200 text-red-700'
                    : 'bg-slate-100 text-slate-600'
                  }`}>{['A','B','C','D'][oi]}</span>
                  {opt}
                </button>
              )
            })}
          </div>
          {q.questionType === 'MCQ' && !revealed[q.id] && (mcqAnswers[q.id]?.length ?? 0) > 0 && mode === 'Learning' && (
            <button onClick={() => handleMcqConfirm(q.id)}
              className="mt-3 w-full rounded-xl bg-amber-500 py-2 text-sm font-semibold text-white hover:bg-amber-600">
              Confirm Selection
            </button>
          )}
          {revealed[q.id] && q.explanation && (
            <div className="mt-4 rounded-xl bg-sky-50 border border-sky-100 px-4 py-3 text-xs text-sky-800">
              💡 {q.explanation}
            </div>
          )}
        </div>

        {/* Navigation */}
        <div className="flex gap-3">
          <button onClick={() => setCurrent(c => Math.max(0, c - 1))} disabled={current === 0}
            className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-medium text-slate-600 disabled:opacity-40 hover:bg-slate-50">
            ← Previous
          </button>
          {current < questions.length - 1 ? (
            <button onClick={() => setCurrent(c => c + 1)}
              className="flex-1 rounded-xl bg-sky-600 py-2.5 text-sm font-semibold text-white hover:bg-sky-700">
              Next →
            </button>
          ) : (
            <button onClick={handleFinish}
              className="flex-1 rounded-xl bg-emerald-600 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700">
              Finish Practice ✓
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
