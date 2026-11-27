import { authApi } from '@/api/auth'
import { useAuth } from '@/context/AuthContext'
import { zodResolver } from '@hookform/resolvers/zod'
import { Brain } from 'lucide-react'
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

  const inputCls = "w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-900 placeholder-gray-400 transition focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"

  return (
    <div className="flex min-h-screen">
      {/* Left Panel */}
      <div className="hidden lg:flex lg:w-1/2 flex-col justify-center bg-gradient-to-br from-indigo-600 via-blue-600 to-blue-700 p-12 text-white">
        <div className="flex items-center gap-3 mb-12">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/20">
            <Brain size={22} />
          </div>
          <span className="text-xl font-bold">NEETPrep AI</span>
        </div>
        <h1 className="text-4xl font-bold leading-tight">Start your NEET<br />journey today</h1>
        <p className="mt-4 text-lg text-blue-100">
          Join thousands of students preparing smarter with AI-powered tools.
        </p>
        <div className="mt-10 rounded-2xl bg-white/10 p-6 backdrop-blur">
          <p className="text-sm text-blue-100 italic">
            "NEETPrep AI helped me identify my weak chapters and improve my score by 40 marks in just 2 months."
          </p>
          <p className="mt-3 text-sm font-semibold">— Priya S., NEET 2025</p>
        </div>
      </div>

      {/* Right Panel */}
      <div className="flex flex-1 items-center justify-center bg-white px-6 py-12">
        <div className="animate-page-enter w-full max-w-md">
          <div className="mb-8">
            <div className="mb-6 flex items-center gap-2 lg:hidden">
              <Brain size={24} className="text-blue-600" />
              <span className="text-lg font-bold text-gray-900">NEETPrep AI</span>
            </div>
            <h2 className="text-3xl font-bold text-gray-900">Create your account</h2>
            <p className="mt-2 text-gray-500">Free forever. No credit card required.</p>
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
            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700">Password</label>
              <input {...register('password')} type="password" placeholder="Min. 6 characters" className={inputCls} />
              {errors.password && <p className="mt-1.5 text-xs text-red-500">{errors.password.message}</p>}
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-gray-700">Confirm password</label>
              <input {...register('confirmPassword')} type="password" placeholder="••••••••" className={inputCls} />
              {errors.confirmPassword && <p className="mt-1.5 text-xs text-red-500">{errors.confirmPassword.message}</p>}
            </div>

            {errors.root && (
              <div className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-600">
                {errors.root.message}
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full rounded-xl bg-blue-600 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 hover:-translate-y-0.5 hover:shadow-md active:translate-y-0 active:scale-[0.98] disabled:opacity-60 disabled:hover:translate-y-0 disabled:hover:shadow-sm"
            >
              {isSubmitting ? 'Creating account…' : 'Create account'}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-gray-500">
            Already have an account?{' '}
            <Link to="/login" className="font-medium text-blue-600 hover:text-blue-700">Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  )
}
