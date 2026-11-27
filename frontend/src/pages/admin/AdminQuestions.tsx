import { questionsApi } from '@/api/questions'
import type { Subject } from '@/types'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { zodResolver } from '@hookform/resolvers/zod'
import { ChevronDown, ChevronUp, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'

const SUBJECT_OPTIONS = [
  { label: 'Physics', value: 0 },
  { label: 'Chemistry', value: 1 },
  { label: 'Biology', value: 2 },
] as const

const schema = z.object({
  subject: z.string().transform(v => parseInt(v, 10)).pipe(z.number().min(0).max(2)),
  chapter: z.string().min(1, 'Required'),
  text: z.string().min(5, 'Too short'),
  option0: z.string().min(1, 'Required'),
  option1: z.string().min(1, 'Required'),
  option2: z.string().min(1, 'Required'),
  option3: z.string().min(1, 'Required'),
  correctOption: z.string().transform(v => parseInt(v, 10)).pipe(z.number().min(0).max(3)),
  explanation: z.string().optional(),
})
type FormData = z.infer<typeof schema>

const SUBJECT_STYLES: Record<number, string> = {
  0: 'bg-blue-50 text-blue-700',
  1: 'bg-emerald-50 text-emerald-700',
  2: 'bg-rose-50 text-rose-700',
}
const SUBJECT_LABELS: Record<number, string> = { 0: 'Physics', 1: 'Chemistry', 2: 'Biology' }

const inputCls = "w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-gray-800 placeholder-slate-400 transition focus:border-purple-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-400/20"

export default function AdminQuestions() {
  const qc = useQueryClient()
  const [filter, setFilter] = useState<Subject | undefined>() // 0 | 1 | 2
  const [showForm, setShowForm] = useState(false)

  const { data: questions, isLoading } = useQuery({
    queryKey: ['questions', filter],
    queryFn: () => questionsApi.list(filter).then(r => r.data),
  })

  const createMutation = useMutation({
    mutationFn: (data: FormData) => questionsApi.create({
      subject: data.subject as unknown as Subject,
      chapter: data.chapter,
      text: data.text,
      options: [data.option0, data.option1, data.option2, data.option3],
      correctOption: data.correctOption,
      correctOptions: [data.correctOption],
      questionType: 'SCQ' as const,
      explanation: data.explanation,
    }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['questions'] }); reset(); setShowForm(false) },
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => questionsApi.delete(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['questions'] }),
  })

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { register, handleSubmit, reset, formState: { errors } } = useForm<FormData>({ resolver: zodResolver(schema) as any })

  return (
    <div className="min-h-full">
      <div className="bg-gradient-to-r from-purple-600 to-indigo-700 px-8 py-8 text-white">
        <h1 className="text-2xl font-bold">Question Bank</h1>
        <p className="mt-1 text-sm text-purple-200">Manage all NEET questions across subjects</p>
      </div>

      <div className="p-6 space-y-5">
        {/* Add Question Toggle */}
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
          <button
            onClick={() => setShowForm(v => !v)}
            className="flex w-full items-center justify-between px-6 py-4 text-left transition hover:bg-slate-50"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-purple-100">
                <Plus size={16} className="text-purple-600" />
              </div>
              <span className="font-semibold text-gray-900">Add New Question</span>
            </div>
            {showForm ? <ChevronUp size={18} className="text-slate-400" /> : <ChevronDown size={18} className="text-slate-400" />}
          </button>

          {showForm && (
            <form onSubmit={handleSubmit(d => createMutation.mutate(d))} className="border-t border-slate-100 px-6 py-5 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-600 uppercase tracking-wide">Subject</label>
                  <select {...register('subject')} className={inputCls}>
                    <option value="">Select subject</option>
                    {SUBJECT_OPTIONS.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
                  </select>
                  {errors.subject && <p className="mt-1 text-xs text-red-500">{errors.subject.message}</p>}
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-600 uppercase tracking-wide">Chapter</label>
                  <input {...register('chapter')} placeholder="e.g. Kinematics" className={inputCls} />
                  {errors.chapter && <p className="mt-1 text-xs text-red-500">{errors.chapter.message}</p>}
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-600 uppercase tracking-wide">Question Text</label>
                <textarea {...register('text')} placeholder="Enter the question..." rows={3} className={inputCls} />
                {errors.text && <p className="mt-1 text-xs text-red-500">{errors.text.message}</p>}
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-600 uppercase tracking-wide">Options</label>
                <div className="grid grid-cols-2 gap-3">
                  {(['option0', 'option1', 'option2', 'option3'] as const).map((key, i) => (
                    <div key={key} className="flex items-center gap-2">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-xs font-bold text-slate-500">
                        {['A','B','C','D'][i]}
                      </span>
                      <input {...register(key)} placeholder={`Option ${i + 1}`} className={inputCls} />
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-600 uppercase tracking-wide">Correct Answer</label>
                  <select {...register('correctOption')} className={inputCls}>
                    {['A','B','C','D'].map((l, i) => <option key={i} value={i}>Option {l}</option>)}
                  </select>
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-600 uppercase tracking-wide">Explanation (optional)</label>
                  <input {...register('explanation')} placeholder="Brief explanation..." className={inputCls} />
                </div>
              </div>

              <div className="flex gap-3 pt-1">
                <button type="submit" disabled={createMutation.isPending}
                  className="rounded-xl bg-purple-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-purple-700 disabled:opacity-60">
                  {createMutation.isPending ? 'Adding…' : 'Add Question'}
                </button>
                <button type="button" onClick={() => { reset(); setShowForm(false) }}
                  className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50">
                  Cancel
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Filter + Table */}
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
          <div className="flex items-center gap-2 border-b border-slate-100 px-6 py-3.5">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-400 mr-1">Filter:</span>
            <button onClick={() => setFilter(undefined)}
              className={`rounded-full px-3.5 py-1 text-xs font-semibold transition ${
                filter === undefined ? 'bg-purple-100 text-purple-700' : 'text-slate-500 hover:bg-slate-100'
              }`}>All</button>
            {SUBJECT_OPTIONS.map(s => (
              <button key={s.value} onClick={() => setFilter(s.value as Subject)}
                className={`rounded-full px-3.5 py-1 text-xs font-semibold transition ${
                  filter === s.value ? 'bg-purple-100 text-purple-700' : 'text-slate-500 hover:bg-slate-100'
                }`}>
                {s.label}
              </button>
            ))}
            <span className="ml-auto text-xs text-slate-400">{questions?.length ?? 0} questions</span>
          </div>

          {isLoading ? (
            <div className="flex h-32 items-center justify-center">
              <div className="h-5 w-5 animate-spin rounded-full border-2 border-purple-600 border-t-transparent" />
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wide text-slate-400">
                <tr>
                  <th className="px-6 py-3">Subject</th>
                  <th className="px-6 py-3">Chapter</th>
                  <th className="px-6 py-3">Question</th>
                  <th className="px-6 py-3 w-12"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {!questions?.length && (
                  <tr><td colSpan={4} className="px-6 py-8 text-center text-slate-400">No questions yet. Add your first question above.</td></tr>
                )}
                {questions?.map(q => (
                  <tr key={q.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-6 py-3.5">
                      <span className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${SUBJECT_STYLES[q.subject as unknown as number] ?? 'bg-slate-100 text-slate-600'}`}>
                        {SUBJECT_LABELS[q.subject as unknown as number] ?? q.subject}
                      </span>
                    </td>
                    <td className="px-6 py-3.5 text-slate-500 text-xs">{q.chapter}</td>
                    <td className="px-6 py-3.5 text-gray-700 max-w-xs truncate">{q.text}</td>
                    <td className="px-6 py-3.5">
                      <button onClick={() => deleteMutation.mutate(q.id)}
                        className="rounded-lg p-1.5 text-slate-300 transition hover:bg-red-50 hover:text-red-500">
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  )
}
