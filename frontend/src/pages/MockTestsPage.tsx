import { testsApi } from '@/api/tests'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'

export default function MockTestsPage() {
  const { data: tests, isLoading } = useQuery({
    queryKey: ['tests'],
    queryFn: () => testsApi.list().then((r) => r.data),
  })

  if (isLoading) return <p className="p-6 text-sm text-gray-500">Loading tests…</p>

  return (
    <div className="space-y-4 p-6">
      <h1 className="text-2xl font-semibold text-gray-900">Mock Tests</h1>
      {tests?.length === 0 && <p className="text-sm text-gray-500">No tests available.</p>}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {tests?.map((test) => (
          <Link
            key={test.id}
            to={`/tests/${test.id}`}
            className="rounded-xl border bg-white p-5 shadow-sm transition hover:shadow-md"
          >
            <h2 className="font-medium text-gray-900">{test.title}</h2>
            <p className="mt-1 text-sm text-gray-500">
              {test.questions.length} questions · {test.durationMinutes} min
            </p>
          </Link>
        ))}
      </div>
    </div>
  )
}
