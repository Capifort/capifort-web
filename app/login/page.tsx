'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { NightAuditScene } from '@/components/login/night-audit-scene'
import { useAuth } from '@/context/auth-context'

export default function LoginPage() {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const { login, user, loading } = useAuth()
  const router = useRouter()

  useEffect(() => {
    if (!loading && user) router.replace('/dashboard')
  }, [user, loading, router])

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!username || !password) {
      setError('Enter your email or username and password.')
      return
    }
    setError('')
    setSubmitting(true)
    try {
      await login(username, password)
      router.push('/dashboard')
    } catch (err: any) {
      setError(err.message || 'Invalid credentials. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="relative flex min-h-screen flex-wrap overflow-hidden bg-[linear-gradient(#071424,#1b3d63)] font-display text-[16px] leading-[1.5] text-[#081626] subpixel-antialiased [&_:focus-visible]:outline [&_:focus-visible]:outline-[3px] [&_:focus-visible]:outline-offset-2 [&_:focus-visible]:outline-[#5b9be8]">
      <main className="relative z-20 flex-[1_1_480px] min-w-0 m-[clamp(12px,1.7vw,24px)] rounded-[12px] bg-white px-[clamp(20px,3vw,44px)] py-7 flex flex-col justify-between gap-12">
        <Link
          className="self-start flex items-center gap-3 min-h-[44px] text-[#081626]"
          href="/"
          aria-label="Capifort home"
        >
          <span className="w-[26px] h-[26px] border-4 border-[#081626] rounded-full" aria-hidden="true"></span>
          <span className="text-[16px] font-medium tracking-[0.24em]">CAPIFORT</span>
        </Link>

        <div className="w-full max-w-[480px] mx-auto">
          <h1 className="mb-2 text-[48px] leading-[1.05] font-semibold tracking-[-0.03em]">Welcome back</h1>
          <p className="mb-8 text-[17px] text-[#42526b]">Your investigations are where you left them.</p>

          <form noValidate className="flex flex-col gap-[22px]" onSubmit={handleSubmit}>
            {error && (
              <p
                className="m-0 px-4 py-3 border border-[#e3b48d] rounded-[6px] bg-[#fdf3ea] text-[#873a00]"
                role="alert"
              >
                {error}
              </p>
            )}
            <div className="flex flex-col gap-2">
              <label className="font-semibold" htmlFor="username">
                Email or username
              </label>
              <input
                className="w-full h-[52px] text-[#081626] bg-white border border-[#7c8ca3] rounded-[6px] px-4"
                id="username"
                type="text"
                autoComplete="username"
                value={username}
                onChange={(event) => setUsername(event.target.value)}
              />
            </div>
            <div className="flex flex-col gap-2">
              <div className="flex justify-between gap-4">
                <label className="font-semibold" htmlFor="password">
                  Password
                </label>
                <Link className="text-[#1d56b8] underline underline-offset-[3px] hover:text-[#081626]" href="#">
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <input
                  className="w-full h-[52px] text-[#081626] bg-white border border-[#7c8ca3] rounded-[6px] pr-[76px] pl-4"
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                />
                <button
                  className="absolute right-1 top-1 h-11 min-w-[60px] text-[15px] font-semibold text-[#42526b] bg-transparent rounded-[4px]"
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
            </div>
            <button
              className="h-[54px] mt-1 text-[17px] font-semibold text-white bg-[#081626] rounded-[6px]"
              type="submit"
              disabled={submitting}
            >
              {submitting ? 'Signing in…' : 'Sign in'}
            </button>
          </form>
        </div>

        <footer className="flex flex-wrap justify-between items-center gap-x-6 gap-y-1 text-[15px] text-[#4d5e76]">
          <span>© 2026 Capifort</span>
          <nav className="flex gap-6" aria-label="Footer">
            <Link className="text-[#42526b] py-2.5" href="#">
              Help
            </Link>
            <Link className="text-[#42526b] py-2.5" href="#">
              Privacy
            </Link>
            <Link className="text-[#42526b] py-2.5" href="#">
              Terms
            </Link>
          </nav>
        </footer>
      </main>
      <NightAuditScene />
    </div>
  )
}
