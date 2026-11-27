import { adminApi } from '@/api/admin'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Activity, Mail, MoreVertical, Search, Trash2, Users } from 'lucide-react'
import { useState } from 'react'

function timeAgo(dateStr: string | null) {
  if (!dateStr) return 'Never'
  const diff = Date.now() - new Date(dateStr).getTime()
  const d = Math.floor(diff / 86400000)
  if (d === 0) return 'Today'
  if (d === 1) return 'Yesterday'
  if (d < 30) return `${d}d ago`
  if (d < 365) return `${Math.floor(d / 30)}mo ago`
  return `${Math.floor(d / 365)}y ago`
}

function Avatar({ name }: { name: string }) {
  const initials = name.split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase()
  const colors = ['bg-sky-500', 'bg-violet-500', 'bg-emerald-500', 'bg-rose-500', 'bg-amber-500']
  const color = colors[name.charCodeAt(0) % colors.length]
  return (
    <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${color} text-xs font-bold text-white`}>
      {initials}
    </div>
  )
}

export default function AdminUsers() {
  const [search, setSearch] = useState('')
  const [menuOpen, setMenuOpen] = useState<string | null>(null)
  const queryClient = useQueryClient()

  const { data: users = [], isLoading } = useQuery({
    queryKey: ['admin-users'],
    queryFn: () => adminApi.getUsers().then(r => r.data),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => adminApi.deleteUser(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin-users'] }),
  })

  const filtered = users.filter(u =>
    u.name.toLowerCase().includes(search.toLowerCase()) ||
    u.email.toLowerCase().includes(search.toLowerCase())
  )

  const totalTests = users.reduce((s, u) => s + u.testsTaken, 0)
  const activeToday = users.filter(u => u.lastActive && timeAgo(u.lastActive) === 'Today').length

  return (
    <div className="min-h-full bg-slate-50">

      {/* Compact hero */}
      <div className="relative overflow-hidden bg-gradient-to-br from-violet-600 via-violet-500 to-indigo-500 px-6 pt-6 pb-14 text-white">
        <div className="pointer-events-none absolute -top-10 -right-10 h-48 w-48 rounded-full bg-white/10 blur-3xl" />
        <h1 className="text-xl font-bold">All Students</h1>
        <p className="mt-0.5 text-sm text-violet-200">Manage and monitor student accounts</p>
      </div>

      {/* Stat cards overlap */}
      <div className="relative z-10 -mt-8 px-6">
        <div className="grid grid-cols-3 gap-3">
          {[
            { label: 'Total Students', value: users.length,  icon: Users,    from: 'from-violet-500', to: 'to-indigo-600' },
            { label: 'Tests Taken',    value: totalTests,    icon: Activity, from: 'from-sky-500',    to: 'to-sky-700' },
            { label: 'Active Today',   value: activeToday,   icon: Activity, from: 'from-emerald-500',to: 'to-teal-600' },
          ].map(({ label, value, icon: Icon, from, to }) => (
            <div key={label} className="rounded-2xl bg-white border border-slate-100 p-4 shadow-sm">
              <div className={`mb-2 inline-flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br ${from} ${to}`}>
                <Icon size={14} className="text-white" />
              </div>
              <p className="text-2xl font-black text-gray-900">{value}</p>
              <p className="text-xs font-medium text-slate-400">{label}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="px-6 py-5 space-y-4">
        {/* Search */}
        <div className="relative max-w-sm">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search by name or email…"
            className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-4 text-sm text-gray-700 shadow-sm outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-100"
          />
        </div>

        {/* Table */}
        <div className="rounded-2xl border border-slate-100 bg-white shadow-sm">
          <div className="border-b border-slate-100 px-6 py-3.5">
            <h2 className="text-sm font-semibold text-gray-900">
              {filtered.length} student{filtered.length !== 1 ? 's' : ''}
            </h2>
          </div>

          {isLoading ? (
            <div className="flex h-48 items-center justify-center">
              <div className="h-7 w-7 animate-spin rounded-full border-2 border-violet-500 border-t-transparent" />
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex h-48 flex-col items-center justify-center gap-3 text-slate-400">
              <Users size={28} className="text-slate-200" />
              <p className="text-sm">{search ? 'No students match your search' : 'No students yet'}</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-50">
              {filtered.map(u => (
                <div key={u.id} className="flex items-center gap-4 px-6 py-3.5 hover:bg-slate-50 transition-colors">
                  <Avatar name={u.name} />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-gray-900 truncate">{u.name}</p>
                    <div className="flex items-center gap-1 mt-0.5">
                      <Mail size={11} className="text-slate-400" />
                      <p className="text-xs text-slate-400 truncate">{u.email}</p>
                    </div>
                  </div>
                  <div className="hidden sm:flex items-center gap-6 text-center shrink-0">
                    <div>
                      <p className="text-sm font-bold text-gray-900">{u.testsTaken}</p>
                      <p className="text-[10px] text-slate-400">Tests</p>
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-gray-700">{timeAgo(u.lastActive)}</p>
                      <p className="text-[10px] text-slate-400">Last active</p>
                    </div>
                    <div>
                      <p className="text-sm text-slate-500">
                        {new Date(u.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                      </p>
                      <p className="text-[10px] text-slate-400">Joined</p>
                    </div>
                  </div>
                  <div className="relative shrink-0">
                    <button onClick={() => setMenuOpen(menuOpen === u.id ? null : u.id)}
                      className="flex h-8 w-8 items-center justify-center rounded-lg hover:bg-slate-100 transition-colors">
                      <MoreVertical size={15} className="text-slate-400" />
                    </button>
                    {menuOpen === u.id && (
                      <div className="absolute right-0 top-9 z-20 w-36 rounded-xl border border-slate-100 bg-white shadow-lg py-1">
                        <button
                          onClick={() => {
                            if (confirm(`Delete ${u.name}?`)) {
                              deleteMutation.mutate(u.id)
                              setMenuOpen(null)
                            }
                          }}
                          className="flex w-full items-center gap-2 px-3 py-2 text-xs font-medium text-red-600 hover:bg-red-50 transition-colors">
                          <Trash2 size={12} /> Delete account
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {menuOpen && <div className="fixed inset-0 z-10" onClick={() => setMenuOpen(null)} />}
    </div>
  )
}
