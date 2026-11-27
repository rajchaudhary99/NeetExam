import { testsApi } from '@/api/tests'
import { useMutation } from '@tanstack/react-query'
import { Atom, Dna, Zap } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'

const SUBJECTS = [
  { label: 'Physics', value: 0, placeholder: 'e.g. Kinematics, Laws of Motion', icon: Zap, color: 'text-sky-600', bg: 'bg-sky-50', active: 'border-sky-500 bg-sky-50', ring: 'ring-blue-500' },
  { label: 'Chemistry', value: 1, placeholder: 'e.g. Chemical Bonding, Equilibrium', icon: Atom, color: 'text-emerald-600', bg: 'bg-emerald-50', active: 'border-emerald-500 bg-emerald-50', ring: 'ring-emerald-500' },
  { label: 'Biology', value: 2, placeholder: 'e.g. Cell Biology, Genetics', icon: Dna, color: 'text-rose-600', bg: 'bg-rose-50', active: 'border-rose-500 bg-rose-50', ring: 'ring-rose-500' },
] as const

export default function GenerateTest() {
  const navigate = useNavigate()
  const [subject, setSubject] = useState<0 | 1 | 2>(0)
  const [chapter, setChapter] = useState('')
  const [questionCount, setQuestionCount] = useState(10)
  const [duration, setDuration] = useState(15)

  const activeSubject = SUBJECTS[subject]

  const mutation = useMutation({
    mutationFn: () => testsApi.generate({ subject, chapter: chapter.trim() || undefined, questionCount, durationMinutes: duration }).then(r => r.data),
    onSuccess: (test) => navigate(`/student/tests/${test.id}/take`),
  })

  return (
    <div className="min-h-full">
      <div className="bg-gradient-to-r from-sky-600 to-indigo-700 px-8 py-8 text-white">
        <h1 className="text-2xl font-bold">Generate Mock Test</h1>
        <p className="mt-1 text-sm text-sky-200">AI generates fresh NEET questions based on your selection</p>
      </div>

      <div className="p-6">
        <div className="mx-auto max-w-2xl space-y-6">

          {/* Subject Selection */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="mb-1 font-semibold text-gray-900">Select Subject</h2>
            <p className="mb-4 text-xs text-gray-400">Choose the subject you want to practice</p>
            <div className="grid grid-cols-3 gap-3">
              {SUBJECTS.map((s) => (
                <button
                  key={s.value}
                  onClick={() => { setSubject(s.value); setChapter('') }}
                  className={`flex flex-col items-center gap-2 rounded-2xl border-2 p-5 transition-all ${
                    subject === s.value ? `${s.active} ring-2 ${s.ring}/30` : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${s.bg}`}>
                    <s.icon size={24} className={s.color} />
                  </div>
                  <span className={`text-sm font-semibold ${subject === s.value ? s.color : 'text-gray-700'}`}>{s.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Chapter / Topic Input */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="mb-1 font-semibold text-gray-900">
              Chapter / Topic <span className="text-xs font-normal text-slate-400">(optional)</span>
            </h2>
            <p className="mb-4 text-xs text-gray-400">Leave blank to generate from the full subject syllabus</p>
            <input
              type="text"
              value={chapter}
              onChange={e => setChapter(e.target.value)}
              placeholder={activeSubject.placeholder}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-gray-800 placeholder-slate-400 transition focus:border-sky-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-400/20"
            />
          </div>

          {/* Settings */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="mb-4 font-semibold text-gray-900">Test Settings</h2>
            <div className="space-y-6">
              <div>
                <div className="mb-3 flex items-center justify-between">
                  <label className="text-sm font-medium text-gray-700">Number of Questions</label>
                  <span className="rounded-lg bg-sky-50 px-3 py-1 text-sm font-bold text-sky-700">{questionCount}</span>
                </div>
                <input type="range" min={5} max={40} step={5} value={questionCount}
                  onChange={e => setQuestionCount(Number(e.target.value))}
                  className="w-full h-2 rounded-full accent-sky-600 cursor-pointer" />
                <div className="mt-1 flex justify-between text-xs text-slate-400"><span>5</span><span>40</span></div>
              </div>

              <div>
                <div className="mb-3 flex items-center justify-between">
                  <label className="text-sm font-medium text-gray-700">Duration</label>
                  <span className="rounded-lg bg-sky-50 px-3 py-1 text-sm font-bold text-sky-700">{duration} min</span>
                </div>
                <input type="range" min={5} max={180} step={5} value={duration}
                  onChange={e => setDuration(Number(e.target.value))}
                  className="w-full h-2 rounded-full accent-sky-600 cursor-pointer" />
                <div className="mt-1 flex justify-between text-xs text-slate-400"><span>5 min</span><span>180 min</span></div>
              </div>
            </div>
          </div>

          {/* Summary + CTA */}
          <div className="rounded-2xl border border-sky-100 bg-sky-50 p-5">
            <div className="mb-4 flex flex-wrap gap-4 text-sm">
              <span className="font-medium text-sky-800">📚 {activeSubject.label}</span>
              <span className="font-medium text-sky-800">📖 {chapter.trim() || 'Full Syllabus'}</span>
              <span className="font-medium text-sky-800">❓ {questionCount} Questions</span>
              <span className="font-medium text-sky-800">⏱ {duration} Minutes</span>
            </div>
            {mutation.isError && (
              <p className="mb-3 text-sm text-red-600">Failed to generate questions. Check that the AI service is running.</p>
            )}
            <button
              onClick={() => mutation.mutate()}
              disabled={mutation.isPending}
              className="w-full rounded-xl bg-sky-600 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-sky-700 active:scale-[0.98] disabled:opacity-60"
            >
              {mutation.isPending ? '✨ AI is generating your test…' : '🚀 Generate & Start Test'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
