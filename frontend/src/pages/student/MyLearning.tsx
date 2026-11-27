import { learningApi } from '@/api/learning'
import { scheduleApi } from '@/api/schedule'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  Atom, BookmarkCheck, BookmarkPlus, CalendarDays,
  CheckCircle2, ChevronDown, ChevronRight, Dna, Zap
} from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'

const SUBJECTS = [
  { id: 0, label: 'Physics',   icon: Zap,  color: 'text-sky-600',     bg: 'bg-sky-50',     active: 'bg-sky-600',     ring: 'ring-blue-200' },
  { id: 1, label: 'Chemistry', icon: Atom, color: 'text-emerald-600', bg: 'bg-emerald-50', active: 'bg-emerald-600', ring: 'ring-emerald-200' },
  { id: 2, label: 'Biology',   icon: Dna,  color: 'text-rose-600',    bg: 'bg-rose-50',    active: 'bg-rose-600',    ring: 'ring-rose-200' },
]

function parseTopics(raw: string): Set<string> {
  return new Set(raw.split(',').map(t => t.trim().toLowerCase()).filter(Boolean))
}

function isInTopics(chapterName: string, topics: Set<string>): boolean {
  const ch = chapterName.toLowerCase()
  for (const t of topics) {
    if (ch.includes(t) || t.includes(ch)) return true
  }
  return false
}

export default function MyLearning() {
  const navigate = useNavigate()
  const qc = useQueryClient()
  const [activeSubject, setActiveSubject] = useState(0)
  const [expanded, setExpanded] = useState<string | null>(null)

  const { data: syllabus, isLoading } = useQuery({
    queryKey: ['syllabus'],
    queryFn: () => learningApi.getSyllabus().then(r => r.data),
  })

  const { data: upcoming } = useQuery({
    queryKey: ['schedule-upcoming'],
    queryFn: () => scheduleApi.getUpcoming().then(r => r.data),
  })

  const updateMutation = useMutation({
    mutationFn: ({ subject, chapter, data }: { subject: number; chapter: string; data: any }) =>
      learningApi.updateChapter(subject, chapter, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['syllabus'] }),
  })

  const nextTest = upcoming?.[0] ?? null

  const nextTestTopics: Set<string> = (() => {
    if (!nextTest || nextTest.isFullSyllabus) return new Set()
    if (activeSubject === 0) return parseTopics(nextTest.physicsTopics)
    if (activeSubject === 1) return parseTopics(nextTest.chemistryTopics)
    return new Set([...parseTopics(nextTest.botanyTopics), ...parseTopics(nextTest.zoologyTopics)])
  })()

  const subjectData = syllabus?.find((s: any) => s.subjectId === activeSubject)
  const rawChapters: any[] = subjectData?.chapters ?? []

  // Only show chapters in the next test; fall back to all if full syllabus or no test
  const chapters = (nextTest && !nextTest.isFullSyllabus && nextTestTopics.size > 0)
    ? rawChapters.filter((c: any) => isInTopics(c.name, nextTestTopics))
    : rawChapters

  const completed = chapters.filter((c: any) => c.isCompleted).length
  const subjectInfo = SUBJECTS[activeSubject]

  const totalChapters = syllabus?.reduce((sum: number, s: any) => sum + (s.chapters?.length ?? 0), 0) ?? 0
  const totalCompleted = syllabus?.reduce((sum: number, s: any) => sum + (s.chapters?.filter((c: any) => c.isCompleted).length ?? 0), 0) ?? 0

  // Test-wise totals across all subjects
  const testChapters = (() => {
    if (!syllabus) return 0
    if (!nextTest || nextTest.isFullSyllabus) return totalChapters
    return syllabus.reduce((sum: number, s: any) => {
      const topics = (() => {
        if (s.subjectId === 0) return parseTopics(nextTest.physicsTopics)
        if (s.subjectId === 1) return parseTopics(nextTest.chemistryTopics)
        return new Set([...parseTopics(nextTest.botanyTopics), ...parseTopics(nextTest.zoologyTopics)])
      })()
      return sum + (s.chapters?.filter((c: any) => isInTopics(c.name, topics)).length ?? 0)
    }, 0)
  })()

  const testCompleted = (() => {
    if (!syllabus) return 0
    if (!nextTest || nextTest.isFullSyllabus) return totalCompleted
    return syllabus.reduce((sum: number, s: any) => {
      const topics = (() => {
        if (s.subjectId === 0) return parseTopics(nextTest.physicsTopics)
        if (s.subjectId === 1) return parseTopics(nextTest.chemistryTopics)
        return new Set([...parseTopics(nextTest.botanyTopics), ...parseTopics(nextTest.zoologyTopics)])
      })()
      return sum + (s.chapters?.filter((c: any) => isInTopics(c.name, topics) && c.isCompleted).length ?? 0)
    }, 0)
  })()

  return (
    <div className="min-h-full bg-slate-50">
      {/* Hero */}
      <div className="relative overflow-hidden bg-gradient-to-br from-sky-700 via-sky-600 to-sky-500 px-5 pt-6 pb-16 sm:px-8 sm:pt-8">
        <div className="pointer-events-none absolute -top-16 -right-16 h-64 w-64 rounded-full bg-white/10 blur-3xl" />
        <div className="relative">
          <p className="text-xs font-medium text-sky-100/80 uppercase tracking-wide">Syllabus</p>
          <h1 className="mt-1 text-2xl font-bold text-white sm:text-3xl">My Learning</h1>
          <p className="mt-1.5 text-sm text-sky-100/70">
            {nextTest && !nextTest.isFullSyllabus
              ? `Showing chapters for ${nextTest.testCode}`
              : 'Track chapters · Prepare for your next test'}
          </p>
        </div>
        <div className="relative mt-5 flex gap-5">
          <div className="text-center">
            <p className="text-lg font-bold text-white">{testChapters}</p>
            <p className="text-xs text-sky-100/70">Chapters</p>
          </div>
          <div className="text-center">
            <p className="text-lg font-bold text-white">{testCompleted}</p>
            <p className="text-xs text-sky-100/70">Completed</p>
          </div>
          <div className="text-center">
            <p className="text-lg font-bold text-amber-300">{testChapters - testCompleted}</p>
            <p className="text-xs text-sky-100/70">Remaining</p>
          </div>
        </div>
      </div>

      {/* Subject tabs (overlap hero) */}
      <div className="relative z-10 -mt-8 px-4 sm:px-8">
        <div className="flex gap-2 rounded-2xl bg-white border border-slate-100 shadow-sm p-2">
          {SUBJECTS.map(s => (
            <button key={s.id} onClick={() => { setActiveSubject(s.id); setExpanded(null) }}
              className={`flex flex-1 items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-xs font-semibold transition-all sm:text-sm ${
                activeSubject === s.id ? `${s.active} text-white shadow-sm` : `${s.bg} ${s.color} hover:opacity-80`
              }`}>
              <s.icon size={14} />
              {s.label}
            </button>
          ))}
        </div>
      </div>

      <div className="px-4 py-5 space-y-4 sm:px-8 sm:py-6">

        {/* Next test banner */}
        {nextTest && (
          <div className={`rounded-2xl border p-4 flex items-start gap-3 ${
            nextTest.isFullSyllabus ? 'border-sky-100 bg-sky-50' : 'border-amber-100 bg-amber-50'
          }`}>
            <div className={`shrink-0 flex h-9 w-9 items-center justify-center rounded-xl ${
              nextTest.isFullSyllabus ? 'bg-sky-600' : 'bg-amber-500'
            }`}>
              <CalendarDays size={16} className="text-white" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <p className="text-sm font-semibold text-gray-800">Next: {nextTest.testCode}</p>
                <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                  nextTest.daysUntil <= 7 ? 'bg-red-100 text-red-700' : 'bg-sky-100 text-sky-700'
                }`}>
                  {nextTest.daysUntil === 0 ? 'Today' : `${nextTest.daysUntil}d away`}
                </span>
              </div>
              <p className={`text-xs mt-0.5 ${nextTest.isFullSyllabus ? 'text-sky-700' : 'text-amber-700'}`}>
                {nextTest.isFullSyllabus
                  ? 'Full Syllabus — showing all chapters'
                  : `Showing only ${subjectInfo.label} chapters in this test`}
              </p>
            </div>
            <button onClick={() => navigate('/student/schedule')}
              className="shrink-0 text-xs font-medium text-sky-600 hover:underline whitespace-nowrap">
              Schedule →
            </button>
          </div>
        )}

        {/* Progress bar */}
        {!isLoading && (
          <div className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-semibold text-gray-700">{subjectInfo.label} Progress</span>
              <span className={`text-sm font-bold ${subjectInfo.color}`}>{completed}/{chapters.length}</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
              <div className={`h-full rounded-full transition-all duration-500 ${subjectInfo.active}`}
                style={{ width: `${chapters.length ? (completed / chapters.length) * 100 : 0}%` }} />
            </div>
          </div>
        )}

        {/* Chapter list */}
        {isLoading ? (
          <div className="flex h-32 items-center justify-center">
            <div className="h-6 w-6 animate-spin rounded-full border-2 border-sky-600 border-t-transparent" />
          </div>
        ) : chapters.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 gap-2 rounded-2xl border border-slate-100 bg-white text-slate-400">
            <CalendarDays size={32} className="text-slate-300" />
            <p className="text-sm">No {subjectInfo.label} chapters listed for this test.</p>
            <button onClick={() => navigate('/student/schedule')}
              className="text-xs font-medium text-sky-600 hover:underline">View schedule →</button>
          </div>
        ) : (
          <div className="space-y-2">
            {chapters.map((chapter: any) => (
              <div key={chapter.name} className={`rounded-2xl border bg-white shadow-sm transition-all ${
                chapter.isCompleted ? 'border-emerald-200' : 'border-slate-100'
              }`}>
                <div className="flex items-center gap-3 p-4 cursor-pointer"
                  onClick={() => setExpanded(expanded === chapter.name ? null : chapter.name)}>
                  <button onClick={e => { e.stopPropagation(); updateMutation.mutate({ subject: activeSubject, chapter: chapter.name, data: { isCompleted: !chapter.isCompleted } }) }}
                    className="shrink-0">
                    <CheckCircle2 size={20} className={chapter.isCompleted ? 'text-emerald-500' : 'text-slate-300 hover:text-slate-400'} />
                  </button>

                  <div className="flex-1 min-w-0">
                    <p className={`text-sm font-semibold ${chapter.isCompleted ? 'text-emerald-700' : 'text-gray-800'}`}>
                      {chapter.name}
                    </p>
                    {chapter.questionsAttempted > 0 && (
                      <p className="text-xs text-slate-400 mt-0.5">
                        {chapter.questionsAttempted} practiced · {chapter.accuracy}% accuracy
                      </p>
                    )}
                  </div>

                  {chapter.questionsAttempted > 0 && (
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      chapter.accuracy >= 70 ? 'bg-emerald-100 text-emerald-700'
                      : chapter.accuracy >= 40 ? 'bg-amber-100 text-amber-700'
                      : 'bg-red-100 text-red-700'
                    }`}>{chapter.accuracy}%</span>
                  )}

                  <button onClick={e => { e.stopPropagation(); updateMutation.mutate({ subject: activeSubject, chapter: chapter.name, data: { isBookmarked: !chapter.isBookmarked } }) }}
                    className="shrink-0 text-slate-300 hover:text-amber-500 transition-colors">
                    {chapter.isBookmarked
                      ? <BookmarkCheck size={16} className="text-amber-500" />
                      : <BookmarkPlus size={16} />}
                  </button>

                  {expanded === chapter.name
                    ? <ChevronDown size={16} className="text-slate-400 shrink-0" />
                    : <ChevronRight size={16} className="text-slate-400 shrink-0" />}
                </div>

                {expanded === chapter.name && (
                  <div className="border-t border-slate-100 px-4 py-4 flex gap-3">
                    <button
                      onClick={() => navigate('/student/tests-module', { state: { aiats: { subject: activeSubject, chapter: chapter.name } } })}
                      className={`rounded-xl px-4 py-2 text-xs font-semibold text-white transition ${subjectInfo.active} hover:opacity-90`}>
                      Generate Test
                    </button>
                    <button
                      onClick={() => navigate('/student/tests-module', { state: { aiats: { subject: activeSubject, chapter: chapter.name } } })}
                      className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50">
                      Practice Questions
                    </button>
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
