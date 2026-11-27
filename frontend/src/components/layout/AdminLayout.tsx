import { useAuth } from '@/context/AuthContext'
import { BookOpen, Brain, CalendarDays, FileQuestion, LayoutDashboard, LogOut, Users } from 'lucide-react'
import { NavLink, Outlet } from 'react-router-dom'

const navItems = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/admin/questions', label: 'Questions', icon: FileQuestion },
  { to: '/admin/tests', label: 'Mock Tests', icon: BookOpen },
  { to: '/admin/users', label: 'Users', icon: Users },
  { to: '/admin/schedule', label: 'AIATS Schedule', icon: CalendarDays },
]

export default function AdminLayout() {
  const { user, logout } = useAuth()
  const initials = user?.name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) ?? 'A'

  return (
    <div className="flex h-screen bg-slate-50">
      <aside className="flex w-60 flex-col border-r border-slate-200 bg-white shadow-sm">
        {/* Logo */}
        <div className="flex items-center gap-3 px-5 py-5 border-b border-slate-100">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-purple-500 to-indigo-600 shadow-sm">
            <Brain size={18} className="text-white" />
          </div>
          <div>
            <p className="text-sm font-bold text-gray-900">NEETPrep AI</p>
            <p className="text-xs text-purple-500 font-medium">Admin Portal</p>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 space-y-0.5 px-3 py-4">
          {navItems.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-purple-50 text-purple-700 shadow-sm'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span className={`flex h-7 w-7 items-center justify-center rounded-lg transition-colors ${isActive ? 'bg-purple-100' : 'bg-slate-100'}`}>
                    <Icon size={15} className={isActive ? 'text-purple-600' : 'text-slate-500'} />
                  </span>
                  {label}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* User */}
        <div className="border-t border-slate-100 p-4">
          <div className="flex items-center gap-3 rounded-xl bg-slate-50 px-3 py-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-purple-400 to-indigo-500 text-xs font-bold text-white">
              {initials}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-gray-800">{user?.name}</p>
              <p className="text-xs text-purple-500">Administrator</p>
            </div>
            <button onClick={logout} title="Sign out" className="text-slate-400 transition hover:text-red-500">
              <LogOut size={15} />
            </button>
          </div>
        </div>
      </aside>

      <main className="flex-1 overflow-y-auto">
        <div className="animate-page-enter h-full">
          <Outlet />
        </div>
      </main>
    </div>
  )
}
