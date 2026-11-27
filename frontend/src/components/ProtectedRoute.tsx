import { useAuth } from '@/context/AuthContext'
import type { Role } from '@/types'
import { Navigate, Outlet } from 'react-router-dom'

interface Props {
  allowedRoles?: Role[]
}

export function ProtectedRoute({ allowedRoles }: Props) {
  const { user, isLoading } = useAuth()

  if (isLoading) return (
    <div className="flex h-screen items-center justify-center">
      <div className="h-7 w-7 animate-spin rounded-full border-2 border-blue-600 border-t-transparent" />
    </div>
  )

  if (!user) return <Navigate to="/login" replace />

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to={user.role === 'Admin' ? '/admin' : '/student'} replace />
  }

  return <Outlet />
}
