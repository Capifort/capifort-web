'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { ChevronsUpDown, Settings, LogOut } from 'lucide-react'
import { useAuth } from '@/context/auth-context'

// Hand-drawn nav icons: one hairline weight, one geometry, so they read as a set
function NavIcon({ children }: { children: React.ReactNode }) {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {children}
    </svg>
  )
}

function InvestigateIcon() {
  return (
    <NavIcon>
      <path d="M4.6 12.4a7.4 7.4 0 0 1 14.8 0" opacity="0.55" />
      <path d="M7.2 13a4.9 4.9 0 0 1 9.6 0" opacity="0.9" />
      <circle cx="12" cy="12.6" r="3.6" fill="#050608" />
      <path d="M1.8 12.8c3.4 2.4 17 2.4 20.4 0" />
      <path d="M5.4 14.4c4 1.1 9.2 1.1 13.2 0" opacity="0.4" />
    </NavIcon>
  )
}

function AuditBookIcon() {
  return (
    <NavIcon>
      <path d="M12 6.4C9.6 5 6.2 4.7 3.5 5.4v12.7c2.7-.7 6.1-.4 8.5 1 2.4-1.4 5.8-1.7 8.5-1V5.4C17.8 4.7 14.4 5 12 6.4Z" />
      <path d="M12 6.4v12.7" opacity="0.5" />
      <path d="M6 9.4h3.6M6 12.2h3.6M6 15h2.4" opacity="0.45" />
      <path d="m14.2 12 1.6 1.6 2.8-3.2" />
    </NavIcon>
  )
}

function SearchIcon() {
  return (
    <NavIcon>
      <circle cx="10.5" cy="10.5" r="6.6" />
      <circle cx="10.5" cy="10.5" r="3.4" opacity="0.4" />
      <path d="M7.4 7.6a4.2 4.2 0 0 1 2.4-1.3" opacity="0.7" />
      <path d="m15.4 15.4 5.1 5.1" strokeWidth="2" />
    </NavIcon>
  )
}

function DocumentsIcon() {
  return (
    <NavIcon>
      <path d="M8.6 3.6h8l3 3v10.6" opacity="0.4" />
      <path d="M4.5 7.6c0-.9.7-1.6 1.6-1.6h6.4l3.6 3.6v10.2c0 .9-.7 1.6-1.6 1.6H6.1c-.9 0-1.6-.7-1.6-1.6Z" />
      <path d="M12.5 6v3.6h3.6" opacity="0.6" />
      <path d="M7.5 13.6h5.6M7.5 16.6h3.8" opacity="0.6" />
    </NavIcon>
  )
}

function ReportsIcon() {
  return (
    <NavIcon>
      <path d="M3.5 20.5h17" opacity="0.4" />
      <path d="M6.5 18v-3.5M11 18v-6.5M15.5 18v-9" strokeWidth="2" />
      <path d="M4.5 11.5C8.5 5.5 14.5 4 19.5 4.8" opacity="0.5" />
      <circle cx="19.6" cy="4.8" r="1" fill="currentColor" stroke="none" />
    </NavIcon>
  )
}

function MemoryIcon() {
  return (
    <NavIcon>
      <path d="M12 3v4.2" />
      <path d="M7 9.4c0-1.2 2.2-2.2 5-2.2s5 1 5 2.2c0 2.7-3 6.2-5 8.4-2-2.2-5-5.7-5-8.4Z" fill="currentColor" fillOpacity="0.08" />
      <path d="M7.4 10c2.2 1.1 7 1.1 9.2 0" opacity="0.55" />
      <path d="M12 17.8v1.8" />
      <ellipse cx="12" cy="20.3" rx="5.4" ry="1.1" opacity="0.35" />
    </NavIcon>
  )
}

const navItems = [
  { href: '/dashboard', label: 'Investigate', subtitle: 'Ask. Discover. Decide.', icon: InvestigateIcon },
  { href: '/dashboard/investigations', label: 'AuditBook', icon: AuditBookIcon },
  { href: '/dashboard/search', label: 'Search', icon: SearchIcon, badge: 'new' },
  { href: '/dashboard/files', label: 'Documents', icon: DocumentsIcon },
  { href: '/dashboard/reports', label: 'Reports', icon: ReportsIcon, badge: 'soon' },
  { href: '/dashboard/memory', label: 'Memory', icon: MemoryIcon, badge: 'soon' },
]

function AccountMenu() {
  const { user, logout } = useAuth()
  const [open, setOpen] = useState(false)
  const domainId = user?.domain_id || user?.domain?.id || null

  return (
    <div className="relative">
      {open && <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />}

      {open && (
        <div className="absolute bottom-full left-0 z-20 mb-2 w-64 rounded-xl border border-slate-200 bg-white p-2 shadow-lg">
          <div className="space-y-3 px-2.5 py-2">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wide text-slate-400">Domain ID</p>
              <p className="mt-0.5 break-all text-sm text-slate-700">{domainId || '—'}</p>
            </div>
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wide text-slate-400">User ID</p>
              <p className="mt-0.5 break-all text-sm text-slate-700">{user?.id || '—'}</p>
            </div>
          </div>

          <div className="my-1.5 border-t border-slate-100" />

          <Link
            href="/dashboard/settings"
            onClick={() => setOpen(false)}
            className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm text-slate-700 hover:bg-slate-50"
          >
            <Settings size={15} strokeWidth={1.75} className="text-slate-400" />
            Settings
          </Link>

          <div className="my-1.5 border-t border-slate-100" />

          <button
            onClick={logout}
            className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm text-slate-700 hover:bg-slate-50"
          >
            <LogOut size={15} strokeWidth={1.75} className="text-slate-400" />
            Log out
          </button>
        </div>
      )}

      <button onClick={() => setOpen((o) => !o)} className="flex min-h-12 w-full items-center gap-3 px-2 text-left">
        <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-[#f5f5f7] text-[13px] font-semibold text-[#0a0b0f]">
          {(user?.username || 'U').slice(0, 1).toUpperCase()}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium text-[#f5f5f7]">{user?.username || 'Account'}</span>
          <span className="block truncate text-xs text-[#858c9b]">{user?.domain?.name || 'Domain'}</span>
        </span>
        <ChevronsUpDown size={15} strokeWidth={1.75} className="flex-shrink-0 text-[#858c9b]" />
      </button>
    </div>
  )
}

export function Sidebar() {
  const pathname = usePathname()

  return (
    <aside className="flex h-full w-64 flex-shrink-0 flex-col justify-between overflow-y-auto bg-[#0a0b0f] px-4 pb-5 pt-7">
      <div>
        <Link href="/dashboard" className="mb-10 flex items-center gap-3 px-2.5 text-white">
          <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="2.6" strokeDasharray="40 16.5" strokeLinecap="round" />
          </svg>
          <span className="text-sm font-semibold tracking-[0.24em]">CAPIFORT</span>
        </Link>

        <nav aria-label="Primary" className="space-y-1.5">
          {navItems.map(({ href, label, subtitle, icon: Icon, badge }) => {
            // An audit page lives in the AuditBook, so it lights AuditBook, not Investigate
            const active = href === '/dashboard' ? pathname === href : pathname.startsWith(href)
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? 'page' : undefined}
                className={`group relative flex min-h-12 items-center gap-3 rounded-[14px] px-2.5 py-2 text-sm font-medium transition duration-200 ${
                  active
                    ? 'bg-gradient-to-b from-[#1d212b] to-[#14171e] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.07),inset_0_0_0_1px_#2a2f3c,0_10px_24px_-14px_rgba(0,0,0,0.9)]'
                    : 'text-[#b4bac7] hover:bg-white/[0.035] hover:text-white hover:shadow-[inset_0_0_0_1px_#1f232d]'
                }`}
              >
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute -left-4 top-1/2 h-6 w-[3px] -translate-y-1/2 rounded-r-full bg-[#ffe2b3] shadow-[0_0_12px_2px_rgba(255,214,150,0.55)]"
                  />
                )}
                <span
                  className={`flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-[11px] transition duration-300 ${
                    active
                      ? 'bg-[radial-gradient(circle_at_50%_0%,#2a2218,#0b0a09_70%)] text-[#ffe6bf] shadow-[inset_0_1px_0_rgba(255,226,180,0.28),inset_0_0_0_1px_rgba(255,214,150,0.35),0_0_24px_-6px_rgba(255,200,120,0.75)]'
                      : 'bg-[radial-gradient(circle_at_50%_0%,#22262f,#0c0e12_72%)] text-[#c9cfda] shadow-[inset_0_1px_0_rgba(255,255,255,0.09),inset_0_0_0_1px_#232833,0_2px_6px_-2px_rgba(0,0,0,0.8)] group-hover:text-white group-hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.14),inset_0_0_0_1px_#353b49,0_2px_10px_-2px_rgba(0,0,0,0.8)]'
                  }`}
                >
                  <Icon />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block">{label}</span>
                  {subtitle && <span className="block text-[11.5px] font-normal text-[#8f96a5]">{subtitle}</span>}
                </span>
                {badge && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10.5px] font-medium ${
                      badge === 'new'
                        ? 'bg-gradient-to-b from-[#2b2445] to-[#1e1a31] text-violet-200 shadow-[inset_0_0_0_1px_rgba(167,139,250,0.28),0_0_14px_-4px_rgba(139,92,246,0.6)]'
                        : 'bg-[#14171e] text-[#8f96a5] shadow-[inset_0_0_0_1px_#232733]'
                    }`}
                  >
                    {badge}
                  </span>
                )}
              </Link>
            )
          })}
        </nav>
      </div>

      <div className="mt-6 border-t border-[#1f222b] pt-3">
        <AccountMenu />
      </div>
    </aside>
  )
}
