import { ProtectedRoute } from '@/components/ProtectedRoute'
import AdminLayout from '@/components/layout/AdminLayout'
import StudentLayout from '@/components/layout/StudentLayout'
import { AuthProvider } from '@/context/AuthContext'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'

const LoginPage = lazy(() => import('@/pages/LoginPage'))
const RegisterPage = lazy(() => import('@/pages/RegisterPage'))
const StudentDashboard = lazy(() => import('@/pages/student/StudentDashboard'))
const StudentTests = lazy(() => import('@/pages/student/StudentTests'))
const TestsModule = lazy(() => import('@/pages/student/TestsModule'))
const TakeTest = lazy(() => import('@/pages/student/TakeTest'))
const TestResult = lazy(() => import('@/pages/student/TestResult'))
const MyLearning = lazy(() => import('@/pages/student/MyLearning'))
const MistakeNotebook = lazy(() => import('@/pages/student/MistakeNotebook'))
const AdminDashboard = lazy(() => import('@/pages/admin/AdminDashboard'))
const AdminQuestions = lazy(() => import('@/pages/admin/AdminQuestions'))
const AdminTests = lazy(() => import('@/pages/admin/AdminTests'))
const AdminUsers = lazy(() => import('@/pages/admin/AdminUsers'))
const AdminSchedule = lazy(() => import('@/pages/student/AiatsSchedule'))
const StudentSchedule = lazy(() => import('@/pages/student/AiatsSchedule'))
const RevisionPlan = lazy(() => import('@/pages/student/RevisionPlan'))

const queryClient = new QueryClient()

function PageLoader() {
  return (
    <div className="flex h-full min-h-screen items-center justify-center bg-slate-50">
      <div className="flex flex-col items-center gap-3">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-blue-600 border-t-transparent" />
        <p className="text-xs text-slate-400">Loading…</p>
      </div>
    </div>
  )
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <Suspense fallback={<PageLoader />}>
            <Routes>
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />

              <Route element={<ProtectedRoute allowedRoles={['Student']} />}>
                <Route element={<StudentLayout />}>
                  <Route path="/student" element={<StudentDashboard />} />
                  <Route path="/student/learning" element={<MyLearning />} />
                  <Route path="/student/tests-module" element={<TestsModule />} />
                  <Route path="/student/tests-module/:tab" element={<TestsModule />} />
                  <Route path="/student/tests" element={<StudentTests />} />
                  <Route path="/student/mistakes" element={<MistakeNotebook />} />
                  <Route path="/student/schedule" element={<StudentSchedule />} />
                  <Route path="/student/revision" element={<RevisionPlan />} />
                  <Route path="/student/tests/:id/take" element={<TakeTest />} />
                  <Route path="/student/tests/:id/result" element={<TestResult />} />
                  {/* Legacy routes — redirect to TestsModule */}
                  <Route path="/student/practice" element={<Navigate to="/student/tests-module" replace />} />
                  <Route path="/student/tests/generate" element={<Navigate to="/student/tests-module" replace />} />
                </Route>
              </Route>

              <Route element={<ProtectedRoute allowedRoles={['Admin']} />}>
                <Route element={<AdminLayout />}>
                  <Route path="/admin" element={<AdminDashboard />} />
                  <Route path="/admin/questions" element={<AdminQuestions />} />
                  <Route path="/admin/tests" element={<AdminTests />} />
                  <Route path="/admin/users" element={<AdminUsers />} />
                  <Route path="/admin/schedule" element={<AdminSchedule />} />
                </Route>
              </Route>

              <Route path="/" element={<Navigate to="/login" replace />} />
              <Route path="*" element={<Navigate to="/login" replace />} />
            </Routes>
          </Suspense>
        </BrowserRouter>
      </AuthProvider>
    </QueryClientProvider>
  )
}
