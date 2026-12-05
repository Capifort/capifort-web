'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { FileText, BarChart3, Database, ChevronsUpDown, Settings, LogOut, Search } from 'lucide-react'
import { useAuth } from '@/context/auth-context'

function InvestigateIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" aria-hidden="true">
      <circle cx="12" cy="12" r="9" strokeDasharray="40 16.5" />
      <circle cx="12" cy="12" r="4.5" fill="currentColor" />
    </svg>
  )
}

const navItems = [
  { href: '/dashboard', label: 'Investigate', subtitle: 'Ask. Discover. Decide.', icon: InvestigateIcon },
  { href: '/dashboard/search', label: 'Search', icon: Search, badge: 'new' },
  { href: '/dashboard/files', label: 'Documents', icon: FileText },
  { href: '/dashboard/reports', label: 'Reports', icon: BarChart3, badge: 'soon' },
  { href: '/dashboard/memory', label: 'Memory', icon: Database, badge: 'soon' },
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

        <nav aria-label="Primary" className="space-y-1">
          {navItems.map(({ href, label, subtitle, icon: Icon, badge }) => {
            // The AuditBook has no nav entry of its own; it belongs to Investigate
            const active =
              href === '/dashboard'
                ? pathname === href || pathname.startsWith('/dashboard/investigations')
                : pathname.startsWith(href)
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? 'page' : undefined}
                className={`flex min-h-12 items-center gap-3 rounded-xl border px-2.5 py-1.5 text-sm font-medium ${
                  active ? 'border-[#2a2f3c] bg-[#171a22] text-white' : 'border-transparent text-[#b4bac7] hover:text-white'
                }`}
              >
                <span
                  className={`flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-[9px] ${
                    active
                      ? 'bg-[#f5f5f7] text-[#0a0b0f] shadow-[0_0_20px_-3px_rgba(255,222,170,0.6)]'
                      : 'bg-[#14171e] text-[#d5dae5] shadow-[inset_0_0_0_1px_#252a35]'
                  }`}
                >
                  <Icon size={17} strokeWidth={1.75} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block">{label}</span>
                  {subtitle && <span className="block text-[11.5px] font-normal text-[#858c9b]">{subtitle}</span>}
                </span>
                {badge && (
                  <span className={`rounded-full px-2 py-0.5 text-[10.5px] ${badge === 'new' ? 'bg-[#221d36] text-violet-300' : 'bg-[#14171e] text-[#858c9b]'}`}>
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
