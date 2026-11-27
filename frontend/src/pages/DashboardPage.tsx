import { testsApi } from '@/api/tests'
import { useAuth } from '@/context/AuthContext'
import { useQuery } from '@tanstack/react-query'
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

export default function DashboardPage() {
  const { user } = useAuth()
  const { data: attempts } = useQuery({
    queryKey: ['attempts'],
    queryFn: () => testsApi.myAttempts().then((r) => r.data),
  })

  const chartData = attempts?.map((a, i) => ({
    attempt: `Test ${i + 1}`,
    score: a.score,
  })) ?? []

  return (
    <div className="space-y-6 p-6">
      <h1 className="text-2xl font-semibold text-gray-900">Welcome, {user?.name}</h1>

      <div className="rounded-xl border bg-white p-6 shadow-sm">
        <h2 className="mb-4 text-lg font-medium text-gray-700">Score Trend</h2>
        {chartData.length === 0 ? (
          <p className="text-sm text-gray-500">No test attempts yet.</p>
        ) : (
          <ResponsiveContainer width="100%" height={260}>
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="attempt" />
              <YAxis domain={[0, 100]} />
              <Tooltip />
              <Line type="monotone" dataKey="score" stroke="#2563eb" strokeWidth={2} dot />
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  )
}
