import { useAuth } from '@/context/AuthContext'
import { AlertCircle, BookOpen, Brain, CalendarDays, FlaskConical, GraduationCap, LayoutDashboard, LogOut, Menu, X } from 'lucide-react'
import { useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'

const navItems = [
  { to: '/student',              label: 'Dashboard',        icon: LayoutDashboard },
  { to: '/student/learning',     label: 'My Learning',      icon: GraduationCap },
  { to: '/student/tests-module', label: 'Tests & Practice', icon: FlaskConical },
  { to: '/student/tests',        label: 'My Tests',         icon: BookOpen },
  { to: '/student/mistakes',     label: 'Mistake Notebook', icon: AlertCircle },
  { to: '/student/schedule',     label: 'AIATS Schedule',   icon: CalendarDays },
  // { to: '/student/revision',     label: 'Revision Plan',    icon: RefreshCw }, // hidden for now
]

// Bottom nav shows only the 4 most important items on mobile
const bottomNavItems = navItems.slice(0, 4)

function SidebarContent({ onClose }: { onClose?: () => void }) {
  const { user, logout } = useAuth()
  const initials = user?.name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) ?? 'S'

  return (
    <div className="flex h-full flex-col bg-sky-950">
      {/* Logo */}
      <div className="flex items-center justify-between px-5 py-5">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500 to-sky-700 shadow-lg shadow-sky-900/40">
            <Brain size={18} className="text-white" />
          </div>
          <div>
            <p className="text-sm font-bold text-white">NEETPrep AI</p>
            <p className="text-xs text-sky-400 font-medium">Student Portal</p>
          </div>
        </div>
        {onClose && (
          <button onClick={onClose} className="text-slate-400 hover:text-white transition-colors lg:hidden">
            <X size={20} />
          </button>
        )}
      </div>

      {/* Nav */}
      <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 py-2">
        {navItems.map(({ to, label, icon: Icon }) => (
          <NavLink key={to} to={to} end={to === '/student'}
            onClick={onClose}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-150 ${
                isActive
                  ? 'bg-sky-600 text-white shadow-lg shadow-sky-900/50'
                  : 'text-sky-200/70 hover:bg-sky-900 hover:text-white'
              }`
            }>
            {({ isActive }) => (
              <>
                <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition-colors ${
                  isActive ? 'bg-white/20' : 'bg-sky-900/60'
                }`}>
                  <Icon size={15} className={isActive ? 'text-white' : 'text-sky-400/70'} />
                </span>
                {label}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      {/* User */}
      <div className="border-t border-sky-900 p-4">
        <div className="flex items-center gap-3 rounded-xl bg-sky-900/60 px-3 py-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-400 to-sky-600 text-xs font-bold text-white shadow-sm">
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-white">{user?.name}</p>
            <p className="text-xs text-slate-400">Student</p>
          </div>
          <button onClick={logout} title="Sign out"
            className="text-slate-500 transition hover:text-red-400">
            <LogOut size={15} />
          </button>
        </div>
      </div>
    </div>
  )
}

export default function StudentLayout() {
  const [drawerOpen, setDrawerOpen] = useState(false)

  return (
    <div className="flex h-screen bg-slate-50">

      {/* ── Desktop sidebar (hidden on mobile) ── */}
      <aside className="hidden lg:flex w-64 shrink-0 flex-col">
        <SidebarContent />
      </aside>

      {/* ── Mobile drawer overlay ── */}
      {drawerOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          {/* Backdrop */}
          <div className="animate-backdrop-in absolute inset-0 bg-black/50 backdrop-blur-sm"
            onClick={() => setDrawerOpen(false)} />
          {/* Drawer */}
          <div className="animate-drawer-in absolute left-0 top-0 h-full w-72 shadow-2xl">
            <SidebarContent onClose={() => setDrawerOpen(false)} />
          </div>
        </div>
      )}

      {/* ── Main content ── */}
      <div className="flex flex-1 flex-col overflow-hidden">

        {/* Mobile top bar */}
        <header className="relative flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 lg:hidden">
          <button onClick={() => setDrawerOpen(true)}
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-600 hover:bg-slate-200 transition-colors">
            <Menu size={18} />
          </button>
          <div className="absolute left-1/2 -translate-x-1/2 flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-sky-500 to-sky-700">
              <Brain size={14} className="text-white" />
            </div>
            <span className="text-sm font-bold text-gray-900">NEETPrep AI</span>
          </div>
          <div className="w-9" />
        </header>

        {/* Page content */}
        <main id="main-scroll" className="flex-1 overflow-y-auto pb-20 lg:pb-0">
          <div className="animate-page-enter h-full">
            <Outlet />
          </div>
        </main>

        {/* ── Mobile bottom nav ── */}
        <nav className="fixed bottom-0 left-0 right-0 z-30 flex border-t border-slate-200 bg-white lg:hidden">
          {bottomNavItems.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} end={to === '/student'}
              className={({ isActive }) =>
                `flex flex-1 flex-col items-center gap-0.5 py-2.5 text-center transition-colors ${
                  isActive ? 'text-sky-600' : 'text-slate-400'
                }`
              }>
              {({ isActive }) => (
                <>
                  <span className={`flex h-7 w-7 items-center justify-center rounded-xl transition-colors ${
                    isActive ? 'bg-sky-50' : ''
                  }`}>
                    <Icon size={17} />
                  </span>
                  <span className="text-[10px] font-medium leading-none">{label.split(' ')[0]}</span>
                </>
              )}
            </NavLink>
          ))}
        </nav>
      </div>
    </div>
  )
}
