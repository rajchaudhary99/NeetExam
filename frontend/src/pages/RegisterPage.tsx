import { authApi } from '@/api/auth'
import { useAuth } from '@/context/AuthContext'
import { zodResolver } from '@hookform/resolvers/zod'
import { Brain, Eye, EyeOff } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useNavigate } from 'react-router-dom'
import { z } from 'zod'

const schema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  confirmPassword: z.string(),
}).refine((d) => d.password === d.confirmPassword, {
  message: 'Passwords do not match',
  path: ['confirmPassword'],
})
type FormData = z.infer<typeof schema>

export default function RegisterPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const { register, handleSubmit, formState: { errors, isSubmitting }, setError } =
    useForm<FormData>({ resolver: zodResolver(schema) })

  async function onSubmit(data: FormData) {
    try {
      await authApi.register(data.name, data.email, data.password)
      const user = await login(data.email, data.password)
      navigate(user.role === 'Admin' ? '/admin' : '/student', { replace: true })
    } catch (err: unknown) {
      const messages = (err as { response?: { data?: unknown } })?.response?.data
      const msg = Array.isArray(messages) ? (messages as string[]).join(' ') : 'Registration failed.'
      setError('root', { message: msg })
    }
  }

  const inputCls = "w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-900 placeholder-gray-400 transition focus:border-sky-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500/20"

  return (
    <div className="flex min-h-screen flex-col lg:flex-row">

      {/* Mobile hero / Desktop left panel */}
      <div className="relative overflow-hidden flex flex-col justify-between bg-gradient-to-br from-sky-500 via-sky-600 to-sky-800 px-6 py-8 text-white lg:w-1/2 lg:p-12">
        <div className="pointer-events-none absolute -top-10 -right-10 h-48 w-48 rounded-full bg-white/10 blur-3xl" />
        <div className="pointer-events-none absolute bottom-0 left-1/4 h-32 w-32 rounded-full bg-sky-300/20 blur-2xl" />

        {/* Logo */}
        <div className="relative flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/20 backdrop-blur">
            <Brain size={22} />
          </div>
          <span className="text-xl font-bold">NEETPrep AI</span>
        </div>

        {/* Desktop content */}
        <div className="relative hidden lg:block">
          <h1 className="text-4xl font-bold leading-tight">Start your NEET<br />journey today</h1>
          <p className="mt-4 text-lg text-sky-100">
            Join thousands of students preparing smarter with AI-powered tools.
          </p>
          <div className="mt-8 rounded-2xl bg-white/10 p-5 backdrop-blur border border-white/10">
            <p className="text-sm text-sky-100 italic">
              "NEETPrep AI helped me identify my weak chapters and improve my score by 40 marks in just 2 months."
            </p>
            <p className="mt-3 text-sm font-semibold">— Priya S., NEET 2025</p>
          </div>
        </div>

        {/* Mobile tagline */}
        <div className="relative mt-4 lg:hidden">
          <p className="text-sm text-sky-100">Join thousands of students preparing smarter</p>
        </div>

        <p className="relative hidden text-xs text-sky-300 lg:block">© 2026 NEETPrep AI. All rights reserved.</p>
      </div>

      {/* Form panel */}
      <div className="flex flex-1 items-center justify-center bg-white px-5 py-10 lg:px-12">
        <div className="animate-page-enter w-full max-w-sm">
          <div className="mb-7">
            <h2 className="text-2xl font-bold text-gray-900 sm:text-3xl">Create your account</h2>
            <p className="mt-1.5 text-sm text-gray-500">Free forever. No credit card required.</p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700">Full name</label>
              <input {...register('name')} placeholder="Raj Vardhan" className={inputCls} />
              {errors.name && <p className="mt-1.5 text-xs text-red-500">{errors.name.message}</p>}
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700">Email address</label>
              <input {...register('email')} type="email" placeholder="you@example.com" className={inputCls} />
              {errors.email && <p className="mt-1.5 text-xs text-red-500">{errors.email.message}</p>}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">Password</label>
                <div className="relative">
                  <input {...register('password')} type={showPassword ? 'text' : 'password'} placeholder="Min. 6 chars" className={inputCls + ' pr-11'} />
                  <button type="button" onClick={() => setShowPassword(v => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors">
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                {errors.password && <p className="mt-1.5 text-xs text-red-500">{errors.password.message}</p>}
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">Confirm</label>
                <div className="relative">
                  <input {...register('confirmPassword')} type={showConfirm ? 'text' : 'password'} placeholder="••••••••" className={inputCls + ' pr-11'} />
                  <button type="button" onClick={() => setShowConfirm(v => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors">
                    {showConfirm ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                {errors.confirmPassword && <p className="mt-1.5 text-xs text-red-500">{errors.confirmPassword.message}</p>}
              </div>
            </div>

            {errors.root && (
              <div className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-600">
                {errors.root.message}
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full rounded-xl bg-sky-600 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-sky-700 active:scale-[0.98] disabled:opacity-60"
            >
              {isSubmitting ? 'Creating account…' : 'Create account'}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-gray-500">
            Already have an account?{' '}
            <Link to="/login" className="font-semibold text-sky-600 hover:text-sky-700">Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  )
}
