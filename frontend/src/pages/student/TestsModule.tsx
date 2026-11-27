import { practiceApi } from '@/api/learning'
import { testsApi } from '@/api/tests'
import { useMutation } from '@tanstack/react-query'
import {
  Atom, BookOpen, CheckCircle, Clock, Dna, FlaskConical,
  Loader2, RotateCcw, Sparkles, Target, Trophy, XCircle, Zap
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'

const SUBJECTS = [
  {
    label: 'Physics', value: 0 as const, placeholder: 'e.g. Kinematics',
    icon: Zap, color: 'text-sky-600', bg: 'bg-sky-50', border: 'border-sky-200',
    ring: 'ring-blue-500', gradient: 'from-sky-500 to-sky-600', dot: 'bg-sky-500',
    activeBg: 'bg-sky-600', lightBg: 'bg-sky-50', textActive: 'text-sky-700',
  },
  {
    label: 'Chemistry', value: 1 as const, placeholder: 'e.g. Chemical Bonding',
    icon: Atom, color: 'text-emerald-600', bg: 'bg-emerald-50', border: 'border-emerald-200',
    ring: 'ring-emerald-500', gradient: 'from-emerald-500 to-teal-600', dot: 'bg-emerald-500',
    activeBg: 'bg-emerald-600', lightBg: 'bg-emerald-50', textActive: 'text-emerald-700',
  },
  {
    label: 'Biology', value: 2 as const, placeholder: 'e.g. Cell Biology',
    icon: Dna, color: 'text-rose-600', bg: 'bg-rose-50', border: 'border-rose-200',
    ring: 'ring-rose-500', gradient: 'from-rose-500 to-pink-600', dot: 'bg-rose-500',
    activeBg: 'bg-rose-600', lightBg: 'bg-rose-50', textActive: 'text-rose-700',
  },
]

const PRACTICE_MODES = [
  { id: 'Learning', label: 'Learning', desc: 'Explanation after each answer', icon: BookOpen, color: 'text-sky-600', bg: 'bg-sky-50', ring: 'ring-violet-400' },
  { id: 'Practice', label: 'Practice', desc: 'Answer without feedback', icon: Target, color: 'text-sky-600', bg: 'bg-sky-50', ring: 'ring-sky-400' },
  { id: 'Timed', label: 'Timed', desc: 'Race against the clock', icon: Clock, color: 'text-amber-600', bg: 'bg-amber-50', ring: 'ring-amber-400' },
]

const DIFFICULTIES = [
  { id: 'Easy',   label: 'Easy',   desc: 'Basic concepts',        color: 'text-emerald-600', bg: 'bg-emerald-50', ring: 'ring-emerald-400', dot: 'bg-emerald-500' },
  { id: 'Medium', label: 'Medium', desc: 'Standard NEET level',   color: 'text-amber-600',   bg: 'bg-amber-50',   ring: 'ring-amber-400',   dot: 'bg-amber-500' },
  { id: 'Hard',   label: 'Hard',   desc: 'Advanced & tricky',     color: 'text-red-600',     bg: 'bg-red-50',     ring: 'ring-red-400',     dot: 'bg-red-500' },
  { id: 'Mixed',  label: 'Mixed',  desc: 'All difficulty levels', color: 'text-sky-600',  bg: 'bg-sky-50',  ring: 'ring-sky-400',  dot: 'bg-sky-500' },
]

type Difficulty = 'Easy' | 'Medium' | 'Hard' | 'Mixed'

function DifficultyPicker({ value, onChange }: { value: Difficulty; onChange: (v: Difficulty) => void }) {
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      {DIFFICULTIES.map(d => {
        const active = value === d.id
        return (
          <button key={d.id} onClick={() => onChange(d.id as Difficulty)}
            className={`flex flex-col items-start gap-1.5 rounded-xl border-2 p-3 text-left transition-all duration-200 ${
              active ? `border-transparent ring-2 ${d.ring} ${d.bg}` : 'border-slate-100 bg-slate-50/50 hover:border-slate-200'
            }`}>
            <div className="flex items-center gap-2">
              <span className={`h-2.5 w-2.5 rounded-full ${d.dot}`} />
              <span className={`text-xs font-semibold ${active ? d.color : 'text-gray-700'}`}>{d.label}</span>
            </div>
            <span className="text-xs text-slate-400 leading-tight">{d.desc}</span>
          </button>
        )
      })}
    </div>
  )
}

type Tab = 'practice' | 'mock'
type PracticeMode = 'Learning' | 'Practice' | 'Timed'
type Stage = 'config' | 'active' | 'done'
type MockTestType = 'ChapterWise' | 'SubjectWise' | 'FullSyllabus' | 'WeakTopic' | 'IncorrectQuestions' | 'AiatsPrep' | 'Custom'

function GeneratingOverlay() {
  useEffect(() => {
    const main = document.querySelector('main')
    if (main) {
      main.scrollTo({ top: 0, behavior: 'smooth' })
      main.style.overflow = 'hidden'
    }
    return () => {
      if (main) main.style.overflow = ''
    }
  }, [])

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-900/70 backdrop-blur-md">
      <div className="animate-in scale-in duration-300 flex flex-col items-center gap-5 rounded-3xl bg-white px-12 py-10 shadow-2xl border border-slate-100">
        <div className="relative flex h-20 w-20 items-center justify-center">
          <div className="absolute inset-0 animate-ping rounded-full bg-sky-100 opacity-75" />
          <div className="absolute inset-2 animate-ping rounded-full bg-sky-200 opacity-50" style={{ animationDelay: '0.3s' }} />
          <div className="relative flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-sky-500 to-sky-800 shadow-lg shadow-sky-200">
            <Sparkles size={30} className="text-white animate-float" />
          </div>
        </div>
        <div className="text-center">
          <p className="text-lg font-bold text-gray-900">Generating with AI</p>
          <p className="mt-1 text-sm text-slate-500">Crafting questions just for you…</p>
        </div>
        <div className="flex gap-2">
          {[0, 1, 2, 3].map(i => (
            <div key={i} className="h-2 w-2 rounded-full bg-sky-500 animate-bounce"
              style={{ animationDelay: `${i * 0.12}s` }} />
          ))}
        </div>
      </div>
    </div>
  )
}

function SubjectPicker({ value, onChange }: { value: number; onChange: (v: 0 | 1 | 2) => void }) {
  return (
    <div className="grid grid-cols-3 gap-3">
      {SUBJECTS.map((s, i) => {
        const active = value === s.value
        return (
          <button key={s.value} onClick={() => onChange(s.value)}
            className={`animate-in fade-in duration-300 stagger-${i + 1} group relative flex flex-col items-center gap-3 rounded-2xl border-2 p-5 transition-all duration-200 overflow-hidden ${
              active
                ? `border-transparent ring-2 ${s.ring} ${s.lightBg} shadow-md`
                : 'border-slate-100 bg-white hover:border-slate-200 hover:shadow-md'
            }`}>
            {active && (
              <div className={`absolute inset-0 bg-gradient-to-br ${s.gradient} opacity-5`} />
            )}
            <div className={`relative flex h-13 w-13 items-center justify-center rounded-2xl transition-all duration-200 group-hover:scale-110 ${active ? s.bg : 'bg-slate-50 group-hover:' + s.bg}`}>
              <s.icon size={26} className={active ? s.color : 'text-slate-400 group-hover:' + s.color} />
            </div>
            <span className={`text-sm font-semibold transition-colors ${active ? s.textActive : 'text-slate-600'}`}>{s.label}</span>
            {active && (
              <span className="absolute top-2.5 right-2.5 flex h-5 w-5 items-center justify-center rounded-full bg-white shadow-sm">
                <CheckCircle size={12} className={s.color} />
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}

function ChapterInput({ subject, value, onChange }: { subject: number; value: string; onChange: (v: string) => void }) {
  const s = SUBJECTS[subject] ?? SUBJECTS[0]
  return (
    <div className="relative">
      <div className={`absolute left-3.5 top-1/2 -translate-y-1/2 transition-colors ${value ? s.color : 'text-slate-300'}`}>
        <s.icon size={15} />
      </div>
      <input value={value} onChange={e => onChange(e.target.value)}
        placeholder={s.placeholder}
        className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-10 py-3 text-sm text-gray-800 placeholder-slate-400 transition-all duration-200 focus:border-sky-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-400/20" />
      {value && (
        <button onClick={() => onChange('')}
          className="absolute right-3 top-1/2 -translate-y-1/2 flex h-5 w-5 items-center justify-center rounded-full bg-slate-200 text-slate-500 hover:bg-slate-300 transition-colors text-xs">
          ✕
        </button>
      )}
    </div>
  )
}

function CountSlider({ value, onChange, min, max, step, label, unit = '' }: {
  value: number; onChange: (v: number) => void; min: number; max: number; step: number; label: string; unit?: string
}) {
  const pct = ((value - min) / (max - min)) * 100
  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <label className="text-sm font-medium text-gray-700">{label}</label>
        <span className="rounded-lg bg-sky-50 px-3 py-1 text-sm font-bold text-sky-700 border border-sky-100">
          {value}{unit}
        </span>
      </div>
      <div className="relative">
        <input type="range" min={min} max={max} step={step} value={value}
          onChange={e => onChange(Number(e.target.value))}
          className="w-full h-2 cursor-pointer rounded-full appearance-none bg-slate-100 accent-indigo-600"
          style={{ background: `linear-gradient(to right, #0ea5e9 ${pct}%, #e2e8f0 ${pct}%)` }} />
      </div>
      <div className="mt-1.5 flex justify-between text-xs text-slate-400">
        <span>{min}{unit}</span><span>{max}{unit}</span>
      </div>
    </div>
  )
}

function QuestionCard({ q, index, total, answer, revealed, mode, onAnswer }: {
  q: any; index: number; total: number; answer: number | undefined; revealed: boolean; mode: PracticeMode;
  onAnswer: (id: string, opt: number) => void
}) {
  const isAnswered = answer !== undefined
  const showResult = revealed || (isAnswered && mode !== 'Practice')

  return (
    <div className="animate-in fade-in slide-in-from-bottom-4 duration-300 rounded-2xl border border-slate-100 bg-white shadow-sm overflow-hidden">
      {/* Card header */}
      <div className="flex items-center justify-between border-b border-slate-50 bg-slate-50/80 px-5 py-3">
        <div className="flex items-center gap-2">
          <span className="rounded-lg bg-sky-100 px-2.5 py-1 text-xs font-bold text-sky-700">Q{index + 1}</span>
          <span className="text-xs text-slate-400">of {total}</span>
          {q.chapter && <span className="rounded-full bg-white border border-slate-200 px-2.5 py-0.5 text-xs text-slate-500">{q.chapter}</span>}
        </div>
        {isAnswered && (
          <span className={`flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
            answer === q.correctOption ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-600'
          }`}>
            {answer === q.correctOption ? <CheckCircle size={11} /> : <XCircle size={11} />}
            {answer === q.correctOption ? 'Correct' : 'Incorrect'}
          </span>
        )}
      </div>

      <div className="p-5">
        <p className="text-sm font-medium text-gray-800 leading-relaxed mb-5">{q.text}</p>
        <div className="space-y-2.5">
          {q.options.map((opt: string, oi: number) => {
            const isSelected = answer === oi
            const isCorrect = oi === q.correctOption
            return (
              <button key={oi} onClick={() => onAnswer(q.id, oi)} disabled={isAnswered}
                className={`w-full flex items-center gap-3 rounded-xl border-2 px-4 py-3 text-sm text-left transition-all duration-200 ${
                  showResult && isCorrect
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                    : showResult && isSelected && !isCorrect
                    ? 'border-red-300 bg-red-50 text-red-700'
                    : isSelected
                    ? 'border-sky-400 bg-sky-50 text-sky-800'
                    : 'border-slate-100 bg-slate-50/50 hover:border-sky-200 hover:bg-sky-50/40 text-gray-700 hover:scale-[1.005]'
                }`}>
                <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold transition-colors ${
                  showResult && isCorrect ? 'bg-emerald-200 text-emerald-800'
                  : showResult && isSelected && !isCorrect ? 'bg-red-200 text-red-700'
                  : isSelected ? 'bg-sky-200 text-sky-800'
                  : 'bg-white border border-slate-200 text-slate-500'
                }`}>{['A', 'B', 'C', 'D'][oi]}</span>
                <span className="flex-1 leading-snug">{opt}</span>
                {showResult && isCorrect && <CheckCircle size={15} className="text-emerald-500 shrink-0" />}
                {showResult && isSelected && !isCorrect && <XCircle size={15} className="text-red-400 shrink-0" />}
              </button>
            )
          })}
        </div>

        {revealed && q.explanation && (
          <div className="mt-4 animate-in fade-in duration-300 flex gap-3 rounded-xl bg-gradient-to-r from-sky-50 to-sky-50 border border-sky-100 px-4 py-3.5">
            <span className="text-base shrink-0">💡</span>
            <p className="text-xs text-sky-800 leading-relaxed">{q.explanation}</p>
          </div>
        )}
      </div>
    </div>
  )
}

export default function TestsModule() {
  const navigate = useNavigate()
  const { tab } = useParams<{ tab?: string }>()
  const { state } = useLocation() as { state?: { aiats?: { testCode: string; subject: 0|1|2; chapter?: string; subjectLabel?: string } } }
  const aiats = state?.aiats

  const [activeTab, setActiveTab] = useState<Tab>((tab as Tab) ?? 'practice')
  const [aiatsBanner, setAiatsBanner] = useState<string | null>(aiats?.testCode ?? null)
  const [subject, setSubject] = useState<0 | 1 | 2>(aiats?.subject ?? 0)
  const [chapter, setChapter] = useState(aiats?.chapter ?? '')
  const [difficulty, setDifficulty] = useState<Difficulty>('Mixed')
  const [practiceMode, setPracticeMode] = useState<PracticeMode>('Learning')
  const [practiceCount, setPracticeCount] = useState(10)
  const [practiceStage, setPracticeStage] = useState<Stage>('config')
  const [questions, setQuestions] = useState<any[]>([])
  const [answers, setAnswers] = useState<Record<string, number>>({})
  const [revealed, setRevealed] = useState<Record<string, boolean>>({})
  const [currentQ, setCurrentQ] = useState(0)
  const [timeLeft, setTimeLeft] = useState(0)
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const startRef = useRef(Date.now())
  const [mockCount, setMockCount] = useState(10)
  const [mockDuration, setMockDuration] = useState(15)
  const [mockTestType, setMockTestType] = useState<MockTestType>('Custom')

  const practiceMutation = useMutation({
    mutationFn: () => practiceApi.generate(subject, chapter.trim() || undefined, practiceCount, difficulty).then(r => r.data),
    onSuccess: data => {
      setQuestions(data.questions)
      setAnswers({})
      setRevealed({})
      setCurrentQ(0)
      startRef.current = Date.now()
      setPracticeStage('active')
      if (practiceMode === 'Timed') {
        setTimeLeft(practiceCount * 60)
        timerRef.current = setInterval(() => {
          setTimeLeft(t => {
            if (t <= 1) { clearInterval(timerRef.current!); finishRef.current(); return 0 }
            return t - 1
          })
        }, 1000)
      }
    },
  })

  const submitPracticeMutation = useMutation({
    mutationFn: (d: any) => practiceApi.submit(d),
  })

  const mockMutation = useMutation({
    mutationFn: () => testsApi.generate({ subject, chapter: chapter.trim() || undefined, questionCount: mockCount, durationMinutes: mockDuration, difficulty, testType: mockTestType }).then(r => r.data),
    onSuccess: test => navigate(`/student/tests/${test.id}/take`),
  })

  useEffect(() => () => { if (timerRef.current) clearInterval(timerRef.current) }, [])

  const handleAnswer = (qId: string, opt: number) => {
    if (answers[qId] !== undefined) return
    setAnswers(p => ({ ...p, [qId]: opt }))
    if (practiceMode === 'Learning') setRevealed(p => ({ ...p, [qId]: true }))
  }

  const finishRef = useRef<() => void>(() => {})

  const finishPractice = () => {
    if (timerRef.current) clearInterval(timerRef.current)
    setPracticeStage('done')
    const correct = questions.filter(q => answers[q.id] === q.correctOption).length
    submitPracticeMutation.mutate({
      subject, chapter: chapter.trim() || undefined, mode: practiceMode,
      totalQuestions: questions.length, correctAnswers: correct,
      durationSeconds: Math.round((Date.now() - startRef.current) / 1000),
      questionIds: questions.map(q => q.id), answers,
    })
  }

  useEffect(() => { finishRef.current = finishPractice })

  const resetPractice = () => { setPracticeStage('config'); setQuestions([]); setAnswers({}); setRevealed({}) }

  const s = SUBJECTS[subject] ?? SUBJECTS[0]

  // ── Config / Mock screen ───────────────────────────────────────────────────
  if (practiceStage === 'config' || activeTab === 'mock') return (
    <div className="min-h-full bg-slate-50">
      {(practiceMutation.isPending || mockMutation.isPending) && <GeneratingOverlay />}

      {/* AIATS Banner */}
      {aiatsBanner && (
        <div className="flex items-center justify-between gap-3 bg-amber-50 border-b border-amber-200 px-5 py-2.5">
          <div className="flex items-center gap-2">
            <Sparkles size={14} className="text-amber-600 shrink-0" />
            <p className="text-xs font-semibold text-amber-800">
              Preparing for <span className="text-amber-900">{aiatsBanner}</span>
              {aiats?.subjectLabel && <> · {aiats.subjectLabel}</>}
              {aiats?.chapter && <> · {aiats.chapter}</>}
            </p>
          </div>
          <button onClick={() => setAiatsBanner(null)} className="text-amber-500 hover:text-amber-700 transition-colors">
            <XCircle size={15} />
          </button>
        </div>
      )}

      {/* Hero */}
      <div className="relative overflow-hidden bg-gradient-to-br from-sky-700 via-sky-600 to-sky-500 px-8 pt-8 pb-10">
        {/* Decorative blobs */}
        <div className="pointer-events-none absolute -top-10 -right-10 h-48 w-48 rounded-full bg-white/10 blur-3xl" />
        <div className="pointer-events-none absolute bottom-0 left-1/3 h-32 w-32 rounded-full bg-purple-400/20 blur-2xl" />

        <div className="animate-in slide-in-from-top duration-300 relative">
          <div className="flex items-center gap-2.5 mb-1">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/20 backdrop-blur">
              <FlaskConical size={16} className="text-white" />
            </div>
            <h1 className="text-xl font-bold text-white">Tests & Practice</h1>
          </div>
          <p className="text-sm text-sky-200 ml-10.5">AI-powered questions tailored to your selection</p>
        </div>

        {/* Tab switcher */}
        <div className="animate-in fade-in duration-500 relative mt-6 flex gap-2 p-1 rounded-2xl bg-white/10 backdrop-blur w-fit">
          {(['practice', 'mock'] as Tab[]).map(t => (
            <button key={t} onClick={() => setActiveTab(t)}
              className={`relative rounded-xl px-5 py-2 text-sm font-semibold transition-all duration-200 ${
                activeTab === t
                  ? 'bg-white text-sky-700 shadow-md'
                  : 'text-white/80 hover:text-white hover:bg-white/10'
              }`}>
              {t === 'practice' ? '✏️ Practice Mode' : '🎯 Mock Test'}
            </button>
          ))}
        </div>

        {/* Stats strip */}
        <div className="animate-in fade-in duration-500 stagger-2 relative mt-5 flex gap-4">
          {[
            { label: 'AI Generated', value: '100%' },
            { label: 'Subjects', value: '3' },
            { label: 'Modes', value: activeTab === 'practice' ? '3' : '1' },
          ].map(({ label, value }) => (
            <div key={label} className="text-center">
              <p className="text-lg font-bold text-white">{value}</p>
              <p className="text-xs text-sky-300">{label}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="p-5 max-w-2xl mx-auto space-y-4 -mt-2">

        {/* Subject card */}
        <div className="animate-in slide-in-from-bottom-4 duration-300 rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-2 mb-4">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-sky-50">
              <Sparkles size={14} className="text-sky-600" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-gray-900">Select Subject</h2>
              <p className="text-xs text-slate-400">Choose what you want to practice</p>
            </div>
          </div>
          <SubjectPicker value={subject} onChange={v => { setSubject(v); setChapter('') }} />
        </div>

        {/* Chapter card */}
        <div className="animate-in slide-in-from-bottom-4 duration-300 stagger-1 rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-2 mb-3">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-50">
              <BookOpen size={14} className="text-slate-500" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-gray-900">
                Chapter / Topic
                <span className="ml-1.5 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-normal text-slate-400">optional</span>
              </h2>
              <p className="text-xs text-slate-400">Leave blank for full syllabus</p>
            </div>
          </div>
          <ChapterInput subject={subject} value={chapter} onChange={setChapter} />
        </div>

        {/* Practice config */}
        {activeTab === 'practice' && (
          <div className="animate-in slide-in-from-bottom-4 duration-300 stagger-2 rounded-2xl border border-slate-100 bg-white p-5 shadow-sm space-y-5">
            <div>
              <h2 className="mb-3 text-sm font-semibold text-gray-900">Practice Mode</h2>
              <div className="grid grid-cols-3 gap-3">
                {PRACTICE_MODES.map((m, i) => {
                  const active = practiceMode === m.id
                  return (
                    <button key={m.id} onClick={() => setPracticeMode(m.id as PracticeMode)}
                      className={`animate-in fade-in duration-200 stagger-${i + 1} group flex flex-col items-start gap-2 rounded-xl border-2 p-3.5 text-left transition-all duration-200 ${
                        active ? `border-transparent ring-2 ${m.ring} ${m.bg}` : 'border-slate-100 hover:border-slate-200 bg-slate-50/50'
                      }`}>
                      <div className={`flex h-8 w-8 items-center justify-center rounded-lg transition-colors ${active ? m.bg : 'bg-white border border-slate-200'}`}>
                        <m.icon size={15} className={active ? m.color : 'text-slate-400'} />
                      </div>
                      <div>
                        <p className={`text-xs font-semibold ${active ? m.color : 'text-gray-700'}`}>{m.label}</p>
                        <p className="text-xs text-slate-400 leading-tight mt-0.5">{m.desc}</p>
                      </div>
                    </button>
                  )
                })}
              </div>
            </div>
            <div className="border-t border-slate-50 pt-4">
              <h2 className="mb-3 text-sm font-semibold text-gray-900">Difficulty Level</h2>
              <DifficultyPicker value={difficulty} onChange={setDifficulty} />
            </div>
            <div className="border-t border-slate-50 pt-4">
              <CountSlider value={practiceCount} onChange={setPracticeCount} min={5} max={20} step={5} label="Number of Questions" />
            </div>
          </div>
        )}

        {/* Mock config */}
        {activeTab === 'mock' && (
          <div className="animate-in slide-in-from-bottom-4 duration-300 stagger-2 rounded-2xl border border-slate-100 bg-white p-5 shadow-sm space-y-5">
            {/* Test Type */}
            <div>
              <h2 className="mb-3 text-sm font-semibold text-gray-900">Test Type</h2>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {([
                  { id: 'Custom',             label: 'Custom',           desc: 'Your selection',          color: 'text-sky-600',     bg: 'bg-sky-50',     ring: 'ring-sky-400' },
                  { id: 'ChapterWise',        label: 'Chapter-wise',     desc: 'Single chapter focus',    color: 'text-sky-600',     bg: 'bg-sky-50',     ring: 'ring-sky-400' },
                  { id: 'SubjectWise',        label: 'Subject-wise',     desc: 'Full subject coverage',   color: 'text-emerald-600', bg: 'bg-emerald-50', ring: 'ring-emerald-400' },
                  { id: 'FullSyllabus',       label: 'Full Syllabus',    desc: 'All chapters mixed',      color: 'text-amber-600',   bg: 'bg-amber-50',   ring: 'ring-amber-400' },
                  { id: 'WeakTopic',          label: 'Weak Topic',       desc: 'Auto-detect weak areas',  color: 'text-red-600',     bg: 'bg-red-50',     ring: 'ring-red-400' },
                  { id: 'IncorrectQuestions', label: 'Incorrect Qs',     desc: 'Retry your mistakes',     color: 'text-rose-600',    bg: 'bg-rose-50',    ring: 'ring-rose-400' },
                  { id: 'AiatsPrep',          label: 'AIATS Prep',       desc: 'AIATS-style questions',   color: 'text-sky-600',     bg: 'bg-sky-50',     ring: 'ring-sky-400' },
                ] as const).map(t => {
                  const active = mockTestType === t.id
                  return (
                    <button key={t.id} onClick={() => setMockTestType(t.id as MockTestType)}
                      className={`flex flex-col items-start gap-1 rounded-xl border-2 p-3 text-left transition-all ${
                        active ? `border-transparent ring-2 ${t.ring} ${t.bg}` : 'border-slate-100 bg-slate-50/50 hover:border-slate-200'
                      }`}>
                      <span className={`text-xs font-semibold ${active ? t.color : 'text-gray-700'}`}>{t.label}</span>
                      <span className="text-xs text-slate-400 leading-tight">{t.desc}</span>
                    </button>
                  )
                })}
              </div>
            </div>
            <div className="border-t border-slate-50 pt-4">
              <h2 className="mb-3 text-sm font-semibold text-gray-900">Difficulty Level</h2>
              <DifficultyPicker value={difficulty} onChange={setDifficulty} />
            </div>
            <div className="border-t border-slate-50 pt-4">
              <CountSlider value={mockCount} onChange={setMockCount} min={5} max={40} step={5} label="Number of Questions" />
            </div>
            <div className="border-t border-slate-50 pt-4">
              <CountSlider value={mockDuration} onChange={setMockDuration} min={5} max={180} step={5} label="Duration" unit=" min" />
            </div>
          </div>
        )}

        {/* Summary + CTA */}
        <div className={`animate-in slide-in-from-bottom-4 duration-300 stagger-3 rounded-2xl p-5 border ${
          activeTab === 'practice'
            ? 'bg-gradient-to-br from-sky-50 to-sky-50 border-sky-100'
            : 'bg-gradient-to-br from-sky-50 to-sky-100 border-sky-100'
        }`}>
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-3">Session Summary</p>
          <div className="flex flex-wrap gap-2 mb-4">
            {[
              { icon: s.icon, text: s.label, color: s.color, bg: s.lightBg },
              { icon: BookOpen, text: chapter.trim() || 'Full Syllabus', color: 'text-slate-600', bg: 'bg-white' },
              { icon: Target, text: `${activeTab === 'practice' ? practiceCount : mockCount} Questions`, color: 'text-sky-600', bg: 'bg-sky-50' },
              { icon: Sparkles, text: difficulty, color: DIFFICULTIES.find(d => d.id === difficulty)?.color ?? 'text-sky-600', bg: DIFFICULTIES.find(d => d.id === difficulty)?.bg ?? 'bg-sky-50' },
              ...(activeTab === 'mock'
                ? [
                    { icon: Clock, text: `${mockDuration} min`, color: 'text-amber-600', bg: 'bg-amber-50' },
                    { icon: Target, text: mockTestType.replace(/([A-Z])/g, ' $1').trim(), color: 'text-sky-600', bg: 'bg-sky-50' },
                  ]
                : [{ icon: PRACTICE_MODES.find(m => m.id === practiceMode)?.icon ?? Sparkles, text: practiceMode, color: PRACTICE_MODES.find(m => m.id === practiceMode)?.color ?? 'text-sky-600', bg: PRACTICE_MODES.find(m => m.id === practiceMode)?.bg ?? 'bg-sky-50' }]
              ),
            ].filter(p => p.icon != null).map(({ icon: Icon, text, color, bg }) => (
              <span key={text} className={`flex items-center gap-1.5 rounded-full ${bg} border border-white/80 px-3 py-1.5 text-xs font-medium shadow-sm`}>
                <Icon size={11} className={color} />
                <span className="text-gray-700">{text}</span>
              </span>
            ))}
          </div>

          {(practiceMutation.isError || mockMutation.isError) && (
            <div className="mb-3 flex items-center gap-2 rounded-xl bg-red-50 border border-red-100 px-3 py-2.5">
              <XCircle size={14} className="text-red-500 shrink-0" />
              <p className="text-xs text-red-600">Failed to generate. Make sure the AI service is running on port 8001.</p>
            </div>
          )}

          <button
            onClick={() => activeTab === 'practice' ? practiceMutation.mutate() : mockMutation.mutate()}
            disabled={practiceMutation.isPending || mockMutation.isPending}
            className={`group w-full relative overflow-hidden rounded-xl py-3.5 text-sm font-semibold text-white shadow-md transition-all duration-200 active:scale-[0.98] disabled:opacity-60 ${
              activeTab === 'practice'
                ? 'bg-gradient-to-r from-sky-600 to-sky-700 hover:from-sky-500 hover:to-sky-500 shadow-sky-200'
                : 'bg-gradient-to-r from-sky-800 to-fuchsia-600 hover:from-purple-500 hover:to-fuchsia-500 shadow-purple-200'
            }`}>
            <span className="relative flex items-center justify-center gap-2">
              {practiceMutation.isPending || mockMutation.isPending
                ? <><Loader2 size={15} className="animate-spin" /> Generating…</>
                : activeTab === 'practice'
                ? <><Sparkles size={15} /> Start Practice Session</>
                : <><Trophy size={15} /> Generate & Start Mock Test</>
              }
            </span>
          </button>
        </div>
      </div>
    </div>
  )

  // ── Active practice session ────────────────────────────────────────────────
  if (practiceStage === 'active') {
    const q = questions[currentQ]
    const answered = Object.keys(answers).length
    const progress = (answered / questions.length) * 100

    return (
      <div className="min-h-full bg-slate-50">
        {/* Sticky header */}
        <div className="sticky top-0 z-10 border-b border-slate-100 bg-white/95 backdrop-blur-sm shadow-sm">
          <div className="flex items-center justify-between px-5 py-3">
            <div className="flex items-center gap-2.5">
              <div className={`flex h-7 w-7 items-center justify-center rounded-lg ${s.lightBg}`}>
                <s.icon size={14} className={s.color} />
              </div>
              <div>
                <p className="text-xs font-semibold text-gray-800">{practiceMode} Mode</p>
                <p className="text-xs text-slate-400">{s.label}{chapter ? ` · ${chapter}` : ''}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-sky-50 border border-sky-100 px-3 py-1 text-xs font-semibold text-sky-700">
                {currentQ + 1}/{questions.length}
              </span>
              <span className="rounded-full bg-emerald-50 border border-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-700">
                {answered} done
              </span>
              {practiceMode === 'Timed' && (
                <span className={`flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold border ${
                  timeLeft < 60
                    ? 'bg-red-50 border-red-100 text-red-600'
                    : 'bg-amber-50 border-amber-100 text-amber-700'
                }`}>
                  <Clock size={11} />
                  {Math.floor(timeLeft / 60)}:{String(timeLeft % 60).padStart(2, '0')}
                </span>
              )}
              <button onClick={finishPractice}
                className="rounded-xl bg-sky-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-sky-700 transition-colors shadow-sm">
                Finish
              </button>
            </div>
          </div>
          {/* Progress bar */}
          <div className="h-1 w-full bg-slate-100">
            <div className="h-full bg-gradient-to-r from-sky-500 to-sky-500 transition-all duration-500 ease-out"
              style={{ width: `${progress}%` }} />
          </div>
        </div>

        <div className="p-5 max-w-2xl mx-auto space-y-4">
          <QuestionCard q={q} index={currentQ} total={questions.length}
            answer={answers[q.id]} revealed={!!revealed[q.id]}
            mode={practiceMode} onAnswer={handleAnswer} />

          {/* Navigation */}
          <div className="flex gap-3">
            <button onClick={() => setCurrentQ(c => Math.max(0, c - 1))} disabled={currentQ === 0}
              className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-medium text-slate-600 disabled:opacity-30 hover:bg-slate-50 transition-colors shadow-sm">
              ← Prev
            </button>
            {currentQ < questions.length - 1 ? (
              <button onClick={() => setCurrentQ(c => c + 1)}
                className="flex-1 rounded-xl bg-sky-600 py-2.5 text-sm font-semibold text-white hover:bg-sky-700 transition-colors shadow-sm">
                Next →
              </button>
            ) : (
              <button onClick={finishPractice}
                className="flex-1 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 py-2.5 text-sm font-semibold text-white hover:opacity-90 transition-opacity shadow-sm">
                Finish Practice ✓
              </button>
            )}
          </div>

          {/* Question palette */}
          <div className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm">
            <p className="mb-3 text-xs font-semibold text-slate-400 uppercase tracking-wide">Question Palette</p>
            <div className="flex flex-wrap gap-2">
              {questions.map((_, i) => {
                const qId = questions[i].id
                const ans = answers[qId]
                const isCurrent = i === currentQ
                const isCorrect = ans === questions[i].correctOption
                return (
                  <button key={i} onClick={() => setCurrentQ(i)}
                    className={`h-8 w-8 rounded-lg text-xs font-semibold transition-all duration-150 ${
                      isCurrent
                        ? 'bg-sky-600 text-white scale-110 shadow-md ring-2 ring-sky-300'
                        : ans !== undefined
                        ? isCorrect
                          ? 'bg-emerald-100 text-emerald-700 border border-emerald-200'
                          : 'bg-red-100 text-red-600 border border-red-200'
                        : 'bg-slate-100 text-slate-500 hover:bg-slate-200 border border-slate-200'
                    }`}>
                    {i + 1}
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      </div>
    )
  }

  // ── Results screen ─────────────────────────────────────────────────────────
  const correct = questions.filter(q => answers[q.id] === q.correctOption).length
  const wrong = Object.keys(answers).length - correct
  const skipped = questions.length - Object.keys(answers).length
  const pct = Math.round((correct / questions.length) * 100)
  const circumference = 2 * Math.PI * 42
  const strokeOffset = circumference * (1 - pct / 100)
  const scoreColor = pct >= 70 ? '#10b981' : pct >= 40 ? '#f59e0b' : '#ef4444'

  return (
    <div className="min-h-full bg-slate-50">
      {/* Results hero */}
      <div className="relative overflow-hidden bg-gradient-to-br from-sky-700 via-sky-600 to-sky-500 px-8 py-8 text-white">
        <div className="pointer-events-none absolute -top-8 -right-8 h-40 w-40 rounded-full bg-white/10 blur-3xl" />
        <div className="animate-in slide-in-from-top duration-300">
          <div className="flex items-center gap-2 mb-1">
            <Trophy size={20} className="text-yellow-300" />
            <h1 className="text-xl font-bold">Practice Complete!</h1>
          </div>
          <p className="text-sm text-sky-200">{practiceMode} Mode · {s.label}{chapter ? ` · ${chapter}` : ''}</p>
        </div>
      </div>

      <div className="p-5 max-w-2xl mx-auto space-y-4">
        {/* Score card */}
        <div className="animate-in scale-in duration-500 rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
          <div className="flex items-center gap-6">
            {/* Animated ring */}
            <div className="relative flex h-28 w-28 shrink-0 items-center justify-center">
              <svg className="absolute inset-0 -rotate-90" viewBox="0 0 100 100">
                <circle cx="50" cy="50" r="42" fill="none" stroke="#f1f5f9" strokeWidth="8" />
                <circle cx="50" cy="50" r="42" fill="none"
                  stroke={scoreColor} strokeWidth="8"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeOffset}
                  strokeLinecap="round"
                  className="animate-draw transition-all duration-1000" />
              </svg>
              <div className="text-center">
                <p className="text-2xl font-bold" style={{ color: scoreColor }}>{pct}%</p>
                <p className="text-xs text-slate-400">score</p>
              </div>
            </div>

            <div className="flex-1 space-y-3">
              <div className="grid grid-cols-3 gap-2">
                {[
                  { label: 'Correct', value: correct, color: 'text-emerald-600', bg: 'bg-emerald-50', border: 'border-emerald-100' },
                  { label: 'Wrong', value: wrong, color: 'text-red-500', bg: 'bg-red-50', border: 'border-red-100' },
                  { label: 'Skipped', value: skipped, color: 'text-slate-500', bg: 'bg-slate-50', border: 'border-slate-100' },
                ].map(({ label, value, color, bg, border }) => (
                  <div key={label} className={`animate-in scale-in duration-300 rounded-xl ${bg} border ${border} p-3 text-center`}>
                    <p className={`text-xl font-bold ${color}`}>{value}</p>
                    <p className="text-xs text-slate-400">{label}</p>
                  </div>
                ))}
              </div>
              <div className="flex gap-2">
                <button onClick={resetPractice}
                  className="flex items-center gap-1.5 rounded-xl bg-sky-600 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-700 transition-colors shadow-sm">
                  <RotateCcw size={12} /> Practice Again
                </button>
                <button onClick={() => navigate('/student/mistakes')}
                  className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 transition-colors">
                  <Target size={12} /> Mistakes
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Review list */}
        <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide px-1">Question Review</p>
        <div className="space-y-3">
          {questions.map((q: any, i: number) => {
            const given = answers[q.id]
            const isCorrect = given === q.correctOption
            return (
              <div key={q.id}
                className={`animate-in fade-in slide-in-from-bottom-4 duration-300 stagger-${Math.min(i + 1, 5)} rounded-2xl border bg-white p-5 shadow-sm ${
                  isCorrect ? 'border-emerald-100' : given !== undefined ? 'border-red-100' : 'border-slate-100'
                }`}>
                <div className="flex items-start gap-3 mb-3">
                  <div className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full mt-0.5 ${
                    isCorrect ? 'bg-emerald-100' : given !== undefined ? 'bg-red-100' : 'bg-slate-100'
                  }`}>
                    {isCorrect
                      ? <CheckCircle size={14} className="text-emerald-600" />
                      : given !== undefined
                      ? <XCircle size={14} className="text-red-500" />
                      : <span className="text-xs text-slate-400">—</span>
                    }
                  </div>
                  <p className="text-sm font-medium text-gray-800 leading-snug">Q{i + 1}. {q.text}</p>
                </div>
                <div className="grid grid-cols-2 gap-1.5 ml-9">
                  {q.options.map((opt: string, oi: number) => (
                    <div key={oi} className={`rounded-lg px-3 py-1.5 text-xs border ${
                      oi === q.correctOption
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-800 font-medium'
                        : oi === given && !isCorrect
                        ? 'bg-red-50 border-red-200 text-red-700'
                        : 'bg-slate-50 border-slate-100 text-slate-500'
                    }`}>
                      <span className="font-semibold">{['A', 'B', 'C', 'D'][oi]}.</span> {opt}
                    </div>
                  ))}
                </div>
                {q.explanation && (
                  <div className="mt-3 ml-9 flex gap-2 rounded-xl bg-sky-50 border border-sky-100 px-3 py-2.5">
                    <span className="text-sm shrink-0">💡</span>
                    <p className="text-xs text-sky-800 leading-relaxed">{q.explanation}</p>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
