import { scheduleApi, type TestScheduleDto } from '@/api/schedule'
import { testsApi } from '@/api/tests'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  Calendar, CheckCircle, Clock, Zap, Atom, Dna, BookOpen,
  Sparkles, ChevronDown, ChevronUp, Trophy, Loader2, X,
  Upload, FileText, CheckCircle2
} from 'lucide-react'
import { useRef, useState, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router-dom'

const TYPE_STYLES: Record<string, { bg: string; text: string; border: string; dot: string }> = {
  UT:    { bg: 'bg-sky-50',    text: 'text-sky-700',    border: 'border-sky-200',    dot: 'bg-sky-500' },
  PT:    { bg: 'bg-amber-50',   text: 'text-amber-700',   border: 'border-amber-200',   dot: 'bg-amber-500' },
  CT:    { bg: 'bg-sky-50',  text: 'text-sky-700',  border: 'border-purple-200',  dot: 'bg-sky-500' },
  AIATS: { bg: 'bg-rose-50',    text: 'text-rose-700',    border: 'border-rose-200',    dot: 'bg-rose-500' },
  FST:   { bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200', dot: 'bg-emerald-500' },
}

const TYPE_LABELS: Record<string, string> = {
  UT: 'Unit Test', PT: 'Part Test', CT: 'Cumulative Test', AIATS: 'AIATS', FST: 'Full Syllabus Test',
}

const FILTERS = ['All', 'UT', 'PT', 'CT', 'AIATS', 'FST'] as const

const SUBJECT_OPTIONS = [
  { value: 0 as const, label: 'Physics',   icon: Zap,      color: 'text-sky-600',    bg: 'bg-sky-50',    ring: 'ring-sky-400' },
  { value: 1 as const, label: 'Chemistry', icon: Atom,     color: 'text-emerald-600', bg: 'bg-emerald-50', ring: 'ring-emerald-400' },
  { value: 2 as const, label: 'Biology',   icon: Dna,      color: 'text-rose-600',    bg: 'bg-rose-50',    ring: 'ring-rose-400' },
]

function TopicRow({ icon: Icon, color, label, topics }: { icon: React.ElementType; color: string; label: string; topics: string }) {
  if (!topics || topics === '') return null
  return (
    <div className="flex gap-2.5">
      <div className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md ${color}`}>
        <Icon size={11} className="text-white" />
      </div>
      <div>
        <span className="text-xs font-semibold text-slate-500">{label}: </span>
        <span className="text-xs text-slate-600">{topics}</span>
      </div>
    </div>
  )
}

// Modal for uploading AIATS question paper
function UploadPaperModal({ s, onClose }: { s: TestScheduleDto; onClose: () => void }) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const fileRef = useRef<HTMLInputElement>(null)
  const [file, setFile] = useState<File | null>(null)
  const [subject, setSubject] = useState<0 | 1 | 2 | undefined>(undefined)
  const [duration, setDuration] = useState(180)
  const [uploaded, setUploaded] = useState(false)
  const [questionCount, setQuestionCount] = useState(0)

  const uploadMutation = useMutation({
    mutationFn: () => testsApi.uploadPaper(file!, s.testCode),
    onSuccess: (r) => { setUploaded(true); setQuestionCount(r.data.questionCount); queryClient.invalidateQueries({ queryKey: ['paper', s.testCode] }) },
  })

  const mockMutation = useMutation({
    mutationFn: () => testsApi.createMockFromPaper(s.testCode, subject, duration),
    onSuccess: test => { onClose(); navigate(`/student/tests/${test.data.id}/take`) },
  })

  const { data: existing } = useQuery({
    queryKey: ['paper', s.testCode],
    queryFn: () => testsApi.getPaperQuestions(s.testCode).then(r => r.data).catch(() => null),
  })

  const hasExisting = existing && existing.questionCount > 0

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="animate-in slide-in-from-bottom-4 duration-300 w-full max-w-md rounded-2xl bg-white shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between bg-gradient-to-r from-rose-600 to-rose-700 px-5 py-4">
          <div>
            <p className="text-xs text-rose-200">Upload Question Paper</p>
            <h3 className="text-base font-bold text-white">{s.testCode}</h3>
          </div>
          <button onClick={onClose} className="flex h-7 w-7 items-center justify-center rounded-full bg-white/20 text-white hover:bg-white/30">
            <X size={14} />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {hasExisting && (
            <div className="flex items-center gap-3 rounded-xl bg-emerald-50 border border-emerald-100 px-4 py-3">
              <CheckCircle2 size={18} className="text-emerald-600 shrink-0" />
              <div>
                <p className="text-sm font-semibold text-emerald-800">Paper already uploaded</p>
                <p className="text-xs text-emerald-600">{existing.questionCount} questions extracted</p>
              </div>
            </div>
          )}

          {!hasExisting && !uploaded && (
            <div>
              <p className="mb-2 text-xs font-semibold text-slate-500 uppercase tracking-wide">Upload Paper (Image or PDF)</p>
              <div
                onClick={() => fileRef.current?.click()}
                className={`flex flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed p-6 cursor-pointer transition-colors ${
                  file ? 'border-sky-400 bg-sky-50' : 'border-slate-200 hover:border-sky-300 hover:bg-slate-50'
                }`}>
                <input ref={fileRef} type="file" accept="image/*,application/pdf" className="hidden"
                  onChange={e => setFile(e.target.files?.[0] ?? null)} />
                {file
                  ? <><FileText size={24} className="text-sky-600" /><p className="text-sm font-medium text-sky-700">{file.name}</p></>
                  : <><Upload size={24} className="text-slate-300" /><p className="text-sm text-slate-400">Click to upload image or PDF</p><p className="text-xs text-slate-300">Max 20MB</p></>
                }
              </div>
              {uploadMutation.isError && (
                <p className="mt-2 text-xs text-red-600 bg-red-50 rounded-lg px-3 py-2">Extraction failed. Try a clearer image.</p>
              )}
              <button
                onClick={() => uploadMutation.mutate()}
                disabled={!file || uploadMutation.isPending}
                className="mt-3 w-full flex items-center justify-center gap-2 rounded-xl bg-rose-600 py-3 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-50 transition-colors">
                {uploadMutation.isPending ? <><Loader2 size={15} className="animate-spin" /> Extracting questions…</> : <><Upload size={15} /> Extract Questions with AI</>}
              </button>
            </div>
          )}

          {(uploaded || hasExisting) && (
            <div className="rounded-xl bg-emerald-50 border border-emerald-100 px-4 py-3 flex items-center gap-3">
              <CheckCircle2 size={18} className="text-emerald-600" />
              <p className="text-sm font-semibold text-emerald-800">
                {uploaded ? `${questionCount} questions extracted!` : `${existing!.questionCount} questions ready`}
              </p>
            </div>
          )}

          {(uploaded || hasExisting) && (
            <div className="space-y-3">
              <div>
                <p className="mb-2 text-xs font-semibold text-slate-500 uppercase tracking-wide">Subject (optional)</p>
                <div className="grid grid-cols-4 gap-2">
                  {[{ label: 'All', value: undefined }, ...SUBJECT_OPTIONS.map(o => ({ label: o.label, value: o.value as number | undefined }))].map(opt => (
                    <button key={String(opt.value)} onClick={() => setSubject(opt.value as any)}
                      className={`rounded-lg py-2 text-xs font-semibold transition-all ${
                        subject === opt.value ? 'bg-sky-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}>{opt.label}</button>
                  ))}
                </div>
              </div>
              <div>
                <p className="mb-2 text-xs font-semibold text-slate-500 uppercase tracking-wide">Duration</p>
                <div className="flex gap-2 flex-wrap">
                  {[60, 120, 180, 200].map(n => (
                    <button key={n} onClick={() => setDuration(n)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                        duration === n ? 'bg-sky-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}>{n}m</button>
                  ))}
                </div>
              </div>
              {mockMutation.isError && (
                <p className="text-xs text-red-600 bg-red-50 rounded-lg px-3 py-2">Failed to create mock test.</p>
              )}
              <button
                onClick={() => mockMutation.mutate()}
                disabled={mockMutation.isPending}
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-sky-600 to-sky-700 py-3 text-sm font-semibold text-white shadow-md hover:opacity-90 disabled:opacity-60 transition-opacity">
                {mockMutation.isPending ? <><Loader2 size={15} className="animate-spin" /> Creating…</> : <><Trophy size={15} /> Start Mock Test from Paper</>}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  , document.body)
}

// Modal for configuring and launching a full mock test for an AIATS
function MockTestModal({ s, onClose }: { s: TestScheduleDto; onClose: () => void }) {
  const navigate = useNavigate()
  const [subject, setSubject] = useState<0 | 1 | 2>(0)
  const [questionCount, setQuestionCount] = useState(30)
  const [duration, setDuration] = useState(30)
  const [difficulty, setDifficulty] = useState<'Easy' | 'Medium' | 'Hard' | 'Mixed'>('Mixed')

  useEffect(() => {
    const el = document.getElementById('main-scroll')
    if (el) el.style.overflow = 'hidden'
    return () => { if (el) el.style.overflow = '' }
  }, [])

  const chapterForSubject = () => {
    if (s.isFullSyllabus) return undefined
    const topics = subject === 0 ? s.physicsTopics
      : subject === 1 ? s.chemistryTopics
      : (s.botanyTopics ? s.botanyTopics + (s.zoologyTopics ? ', ' + s.zoologyTopics : '') : s.zoologyTopics)
    return topics?.trim() || undefined
  }

  const mockMutation = useMutation({
    mutationFn: () => testsApi.generate({
      subject,
      chapter: chapterForSubject(),
      questionCount,
      durationMinutes: duration,
      difficulty,
    }).then(r => r.data),
    onSuccess: test => navigate(`/student/tests/${test.id}/take`),
  })

  const subj = SUBJECT_OPTIONS[subject]
  const topicsPreview = chapterForSubject()

  const DIFFICULTY_STYLES: Record<string, { active: string; icon: string }> = {
    Easy:   { active: 'bg-emerald-500 text-white', icon: '🟢' },
    Medium: { active: 'bg-amber-500 text-white',   icon: '🟡' },
    Hard:   { active: 'bg-red-500 text-white',     icon: '🔴' },
    Mixed:  { active: 'bg-sky-600 text-white',     icon: '🎯' },
  }

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />

      {/* Modal — bottom sheet on mobile, centered card on sm+ */}
      <div className="animate-in slide-in-from-bottom-4 sm:slide-in-from-bottom-6 fade-in duration-300 relative w-full sm:max-w-md sm:mx-4 max-h-[92vh] sm:max-h-[90vh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-white shadow-2xl overflow-hidden">

        {/* Header */}
        <div className="relative shrink-0 bg-gradient-to-br from-sky-500 via-sky-600 to-indigo-700 px-5 pt-2 pb-5 sm:px-6 sm:pt-6 sm:pb-7">
          {/* Mobile drag handle */}
          <div className="flex justify-center mb-2 sm:hidden">
            <div className="h-1 w-10 rounded-full bg-white/40" />
          </div>
          <div className="pointer-events-none absolute inset-0 overflow-hidden">
            <div className="absolute -top-10 -right-10 h-40 w-40 rounded-full bg-white/10 blur-3xl" />
            <div className="absolute bottom-0 left-1/3 h-24 w-24 rounded-full bg-indigo-400/20 blur-2xl" />
          </div>
          <div className="relative flex items-start justify-between">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="rounded-full bg-white/20 border border-white/30 px-2.5 py-0.5 text-xs font-semibold text-white tracking-wide">
                  🎯 Full Mock Test
                </span>
                {s.isFullSyllabus && (
                  <span className="rounded-full bg-emerald-400/30 border border-emerald-300/40 px-2.5 py-0.5 text-xs font-semibold text-emerald-100">
                    Full Syllabus
                  </span>
                )}
              </div>
              <h3 className="text-xl font-extrabold text-white tracking-tight sm:text-2xl">{s.testCode}</h3>
              <p className="mt-0 text-xs text-sky-200 sm:mt-0.5 sm:text-sm">
                {new Date(s.testDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}
              </p>
            </div>
            <button
              onClick={onClose}
              className="flex h-8 w-8 items-center justify-center rounded-full bg-white/20 text-white hover:bg-white/35 transition-colors mt-1"
            >
              <X size={15} />
            </button>
          </div>
          {/* Live summary pills */}
          <div className="relative mt-2.5 flex flex-wrap gap-1.5 sm:mt-4 sm:gap-2">
            {[
              { label: subj.label,            icon: '📚' },
              { label: `${questionCount} Qs`, icon: '❓' },
              { label: `${duration} min`,      icon: '⏱️' },
              { label: difficulty,             icon: DIFFICULTY_STYLES[difficulty].icon },
            ].map(({ label, icon }) => (
              <span key={label} className="flex items-center gap-1.5 rounded-full bg-white/15 border border-white/25 px-3 py-1 text-xs font-semibold text-white">
                {icon} {label}
              </span>
            ))}
          </div>
        </div>

        {/* Scrollable body */}
        <div className="overflow-y-auto overscroll-contain flex-1 px-5 py-4 space-y-4 sm:px-6 sm:py-5 sm:space-y-5" style={{ WebkitOverflowScrolling: 'touch' }}>

          {/* Subject */}
          <div>
            <p className="mb-2.5 text-xs font-bold text-slate-400 uppercase tracking-widest">Subject</p>
            <div className="grid grid-cols-3 gap-2">
              {SUBJECT_OPTIONS.map(opt => (
                <button
                  key={opt.value}
                  onClick={() => setSubject(opt.value)}
                  className={`flex flex-col items-center gap-1.5 rounded-2xl border-2 py-4 transition-all active:scale-95 ${
                    subject === opt.value
                      ? `${opt.bg} border-transparent ring-2 ${opt.ring} shadow-sm`
                      : 'border-slate-100 bg-slate-50 hover:border-slate-200'
                  }`}
                >
                  <opt.icon size={22} className={subject === opt.value ? opt.color : 'text-slate-300'} />
                  <span className={`text-xs font-bold ${subject === opt.value ? opt.color : 'text-slate-500'}`}>
                    {opt.label}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Topics preview */}
          {topicsPreview && (
            <div className="rounded-2xl bg-slate-50 border border-slate-100 px-4 py-3">
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wide mb-1.5">Syllabus</p>
              <p className="text-xs text-slate-600 leading-relaxed">{topicsPreview}</p>
            </div>
          )}
          {s.isFullSyllabus && (
            <div className="rounded-2xl bg-emerald-50 border border-emerald-100 px-4 py-3 flex items-center gap-2">
              <span className="text-base">📚</span>
              <p className="text-xs font-semibold text-emerald-700">Full NEET Syllabus — Class XI & XII</p>
            </div>
          )}

          {/* Difficulty */}
          <div>
            <p className="mb-2.5 text-xs font-bold text-slate-400 uppercase tracking-widest">Difficulty</p>
            <div className="grid grid-cols-4 gap-2">
              {(['Easy', 'Medium', 'Hard', 'Mixed'] as const).map(d => (
                <button
                  key={d}
                  onClick={() => setDifficulty(d)}
                  className={`rounded-xl py-3 text-xs font-bold transition-all active:scale-95 ${
                    difficulty === d
                      ? DIFFICULTY_STYLES[d].active + ' shadow-sm'
                      : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                  }`}
                >
                  <span className="block text-base mb-0.5">{DIFFICULTY_STYLES[d].icon}</span>
                  {d}
                </button>
              ))}
            </div>
          </div>

          {/* Questions + Duration */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="mb-2.5 text-xs font-bold text-slate-400 uppercase tracking-widest">Questions</p>
              <div className="flex flex-wrap gap-1.5">
                {[10, 20, 30, 45, 90].map(n => (
                  <button
                    key={n}
                    onClick={() => setQuestionCount(n)}
                    className={`rounded-xl px-3 py-2.5 text-xs font-bold transition-all active:scale-95 ${
                      questionCount === n
                        ? 'bg-sky-600 text-white shadow-sm'
                        : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                    }`}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <p className="mb-2.5 text-xs font-bold text-slate-400 uppercase tracking-widest">Duration</p>
              <div className="flex flex-wrap gap-1.5">
                {[15, 30, 45, 60, 120].map(n => (
                  <button
                    key={n}
                    onClick={() => setDuration(n)}
                    className={`rounded-xl px-3 py-2.5 text-xs font-bold transition-all active:scale-95 ${
                      duration === n
                        ? 'bg-sky-600 text-white shadow-sm'
                        : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                    }`}
                  >
                    {n}m
                  </button>
                ))}
              </div>
            </div>
          </div>

          {mockMutation.isError && (
            <div className="flex items-center gap-2 rounded-xl bg-red-50 border border-red-100 px-4 py-3">
              <span className="text-base">⚠️</span>
              <p className="text-xs text-red-600">Failed to generate. Make sure the AI service is running.</p>
            </div>
          )}

          {/* CTA */}
          <button
            onClick={() => mockMutation.mutate()}
            disabled={mockMutation.isPending}
            className="w-full flex items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-r from-sky-500 to-indigo-600 py-4 text-sm font-bold text-white shadow-lg shadow-sky-200/60 hover:opacity-90 transition-all disabled:opacity-60 active:scale-[0.98]"
          >
            {mockMutation.isPending
              ? <><Loader2 size={16} className="animate-spin" /> Generating your test…</>
              : <><Trophy size={16} /> Generate & Start Mock Test</>
            }
          </button>

          <p className="text-center text-xs text-slate-400 pb-safe pb-2">Powered by AI · Questions tailored to NEET pattern</p>
        </div>
      </div>
    </div>
  , document.body)
}

function ScheduleCard({ s, isNext }: { s: TestScheduleDto; isNext: boolean }) {
  const [expanded, setExpanded] = useState(false)
  const [practiceOpen, setPracticeOpen] = useState(false)
  const [mockModalOpen, setMockModalOpen] = useState(false)
  const [uploadModalOpen, setUploadModalOpen] = useState(false)
  const navigate = useNavigate()
  const style = TYPE_STYLES[s.testType] ?? TYPE_STYLES.UT
  const date = new Date(s.testDate)
  const dateStr = date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
  const dayStr = date.toLocaleDateString('en-IN', { weekday: 'long' })

  const practiceTopics: { subject: 0 | 1 | 2; subjectLabel: string; chapter: string; color: string; icon: React.ElementType }[] = []
  if (!s.isFullSyllabus) {
    const add = (topics: string, subject: 0 | 1 | 2, label: string, color: string, icon: React.ElementType) => {
      topics.split(',').map(t => t.trim()).filter(Boolean).forEach(chapter => {
        practiceTopics.push({ subject, subjectLabel: label, chapter, color, icon })
      })
    }
    if (s.physicsTopics)   add(s.physicsTopics,   0, 'Physics',   'bg-sky-500',    Zap)
    if (s.chemistryTopics) add(s.chemistryTopics, 1, 'Chemistry', 'bg-emerald-500', Atom)
    if (s.botanyTopics)    add(s.botanyTopics,    2, 'Biology',   'bg-rose-500',    Dna)
    if (s.zoologyTopics)   add(s.zoologyTopics,   2, 'Biology',   'bg-rose-500',    Dna)
  }

  return (
    <>
      {mockModalOpen && <MockTestModal s={s} onClose={() => setMockModalOpen(false)} />}
      {uploadModalOpen && <UploadPaperModal s={s} onClose={() => setUploadModalOpen(false)} />}

      <div className={`relative rounded-2xl border-2 bg-white shadow-sm transition-all ${
        isNext ? 'border-sky-400 shadow-blue-100' : s.isPast ? 'border-slate-100 opacity-70' : 'border-slate-200 hover:border-slate-300'
      }`}>
        {isNext && (
          <div className="absolute -top-3 left-4 rounded-full bg-sky-600 px-3 py-0.5 text-xs font-bold text-white shadow">
            Next Up
          </div>
        )}

        <div className="p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${style.bg}`}>
                {s.isPast
                  ? <CheckCircle size={18} className="text-slate-400" />
                  : <Clock size={18} className={style.text} />
                }
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-base font-bold text-gray-900">{s.testCode}</span>
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${style.bg} ${style.text}`}>
                    {TYPE_LABELS[s.testType] ?? s.testType}
                  </span>
                  {s.isFullSyllabus && (
                    <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                      Full Syllabus
                    </span>
                  )}
                </div>
                <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-slate-400">
                  <Calendar size={11} />
                  <span>{dateStr}</span>
                  <span>·</span>
                  <span>{dayStr}</span>
                  {!s.isPast && s.daysUntil > 0 && (
                    <>
                      <span>·</span>
                      <span className={`font-semibold ${s.daysUntil <= 7 ? 'text-red-500' : 'text-sky-500'}`}>
                        {s.daysUntil}d away
                      </span>
                    </>
                  )}
                  {s.isPast && <span className="font-medium text-slate-400">Completed</span>}
                </div>
              </div>
            </div>

            {/* Action buttons */}
            <div className="shrink-0 flex flex-col xs:flex-row flex-wrap items-end xs:items-center gap-1.5">
              <button onClick={() => setExpanded(v => !v)}
                className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-500 transition hover:bg-slate-50">
                {expanded ? 'Hide' : 'Topics'}
              </button>

              <button onClick={() => setUploadModalOpen(true)}
                className="flex items-center gap-1 rounded-lg bg-rose-50 border border-rose-200 px-2.5 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100">
                <Upload size={11} />
                <span className="hidden sm:inline">Upload</span>
                <span className="sm:hidden">Paper</span>
              </button>

              <button onClick={() => setMockModalOpen(true)}
                className="flex items-center gap-1 rounded-lg bg-gradient-to-r from-sky-600 to-sky-700 px-2.5 py-1.5 text-xs font-semibold text-white transition hover:opacity-90 shadow-sm">
                <Trophy size={11} />
                <span>Mock</span>
              </button>

              {!s.isFullSyllabus && practiceTopics.length > 0 && (
                <button onClick={() => setPracticeOpen(v => !v)}
                  className="flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-200">
                  <Sparkles size={11} />
                  <span>Practice</span>
                  {practiceOpen ? <ChevronUp size={11} /> : <ChevronDown size={11} />}
                </button>
              )}
              {s.isFullSyllabus && (
                <button
                  onClick={() => navigate('/student/tests-module', { state: { aiats: { testCode: s.testCode, subject: 0, chapter: undefined, isFullSyllabus: true } } })}
                  className="flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-200">
                  <Sparkles size={11} /> Practice
                </button>
              )}
            </div>
          </div>

          {/* Topic-wise practice picker */}
          {practiceOpen && practiceTopics.length > 0 && (
            <div className="mt-3 border-t border-slate-100 pt-3">
              <p className="mb-2.5 text-xs font-semibold text-slate-500 uppercase tracking-wide">Pick a topic to practice:</p>
              <div className="flex flex-wrap gap-2">
                {practiceTopics.map(({ subject, subjectLabel, chapter, color, icon: Icon }) => (
                  <button
                    key={`${subject}-${chapter}`}
                    onClick={() => navigate('/student/tests-module', {
                      state: { aiats: { testCode: s.testCode, subject, chapter, subjectLabel } }
                    })}
                    className="flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:border-sky-300 hover:bg-sky-50 hover:text-sky-700">
                    <span className={`flex h-4 w-4 items-center justify-center rounded-full ${color}`}>
                      <Icon size={9} className="text-white" />
                    </span>
                    <span className="text-slate-400">{subjectLabel}</span>
                    <span>·</span>
                    {chapter}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Topics detail */}
          {expanded && !s.isFullSyllabus && (
            <div className="mt-4 space-y-2 rounded-xl bg-slate-50 p-4">
              <TopicRow icon={Zap}      color="bg-sky-500"    label="Physics"   topics={s.physicsTopics} />
              <TopicRow icon={Atom}     color="bg-emerald-500" label="Chemistry" topics={s.chemistryTopics} />
              <TopicRow icon={Dna}      color="bg-rose-500"    label="Botany"    topics={s.botanyTopics} />
              <TopicRow icon={BookOpen} color="bg-sky-500"  label="Zoology"   topics={s.zoologyTopics} />
            </div>
          )}
          {expanded && s.isFullSyllabus && (
            <div className="mt-4 rounded-xl bg-emerald-50 p-4 text-sm font-medium text-emerald-700">
              📚 Complete NEET Syllabus — Class XI & XII (Physics, Chemistry, Botany, Zoology)
            </div>
          )}
        </div>
      </div>
    </>
  )
}

export default function AiatsSchedule() {
  const [filter, setFilter] = useState<typeof FILTERS[number]>('All')
  const [showPast, setShowPast] = useState(false)

  const { data: schedules, isLoading } = useQuery({
    queryKey: ['schedule'],
    queryFn: () => scheduleApi.getAll().then(r => r.data),
  })

  const nextTestIndex = schedules?.findIndex(s => !s.isPast) ?? -1
  const filtered = schedules?.filter(s => {
    if (!showPast && s.isPast) return false
    if (filter !== 'All' && s.testType !== filter) return false
    return true
  }) ?? []

  const upcoming = schedules?.filter(s => !s.isPast) ?? []
  const past     = schedules?.filter(s => s.isPast)  ?? []

  return (
    <div className="min-h-full">
      <div className="bg-gradient-to-br from-sky-600 via-sky-600 to-indigo-700 px-4 py-6 text-white sm:px-8 sm:py-8">
        <h1 className="text-lg font-bold sm:text-2xl">AIATS Prime Schedule</h1>
        <p className="mt-0.5 text-xs text-sky-200 sm:text-sm">NEET 2026-27 · Class XII Passed · 2:00 PM – 5:00 PM</p>
        <div className="mt-4 grid grid-cols-3 gap-2 sm:flex sm:flex-wrap sm:gap-3">
          {[
            { label: 'Total', value: schedules?.length ?? 0 },
            { label: 'Upcoming', value: upcoming.length },
            { label: 'Done', value: past.length },
          ].map(({ label, value }) => (
            <div key={label} className="rounded-xl bg-white/15 px-3 py-2 text-center backdrop-blur sm:px-4">
              <p className="text-xl font-bold sm:text-2xl">{value}</p>
              <p className="text-xs text-sky-200">{label}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="p-4 space-y-4 sm:p-6 sm:space-y-5">
        {/* Legend */}
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-sm sm:px-5">
          {Object.entries(TYPE_LABELS).map(([type, label]) => {
            const st = TYPE_STYLES[type]
            return (
              <div key={type} className="flex items-center gap-1.5">
                <span className={`h-2.5 w-2.5 rounded-full ${st.dot}`} />
                <span className="text-xs text-slate-600"><span className="font-semibold">{type}</span> — {label}</span>
              </div>
            )
          })}
        </div>

        {/* Filters */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            {FILTERS.map(f => (
              <button key={f} onClick={() => setFilter(f)}
                className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                  filter === f ? 'bg-sky-600 text-white shadow-sm' : 'border border-slate-200 bg-white text-slate-600'
                }`}>
                {f}
              </button>
            ))}
          </div>
          <button onClick={() => setShowPast(v => !v)}
            className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
              showPast ? 'bg-slate-700 text-white' : 'border border-slate-200 bg-white text-slate-600'
            }`}>
            {showPast ? '✓ Past' : 'Past'}
          </button>
        </div>

        {isLoading ? (
          <div className="flex h-32 items-center justify-center">
            <div className="h-6 w-6 animate-spin rounded-full border-2 border-sky-600 border-t-transparent" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex h-32 items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-400">
            No tests match the selected filter.
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map(s => {
              const globalIndex = schedules?.findIndex(x => x.id === s.id) ?? -1
              return (
                <ScheduleCard key={s.id} s={s} isNext={globalIndex === nextTestIndex && !showPast} />
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
