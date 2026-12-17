'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  ArrowUp, ArrowRight, ChevronDown, ChevronRight, Plus,
} from 'lucide-react'
import { useAuth } from '@/context/auth-context'
import { Spinner } from '@/components/spinner'
import { listInvestigations, startAudit, type Investigation } from '@/lib/sherlock-api'

// Placeholder: the investigation API doesn't accept a document selection yet
const selectedDocuments = ['Annual 2025', 'Q4 Financials', 'Investor Deck']

const STATUS_LABELS: Record<string, string> = {
  interpreting: 'Reading your question',
  clarifying: 'Needs your answers',
  planning: 'Drafting the plan',
  awaiting_approval: 'Awaiting approval',
  starting: 'Starting',
  running: 'In progress',
  paused: 'Paused',
  needs_input: 'Waiting for you',
  awaiting_controls: 'Needs your approval',
  in_review: 'Ready to close',
  completed: 'Closed',
  failed: 'Failed',
  cancelled: 'Cancelled',
  draft: 'Draft',
}

const STATUS_PILLS: Record<string, string> = {
  starting: 'bg-sky-50 text-sky-700',
  running: 'bg-sky-50 text-sky-700',
  needs_input: 'bg-amber-50 text-amber-800',
  awaiting_controls: 'bg-amber-50 text-amber-800',
  in_review: 'bg-emerald-50 text-emerald-700',
  completed: 'bg-emerald-50 text-emerald-700',
  failed: 'bg-red-50 text-red-700',
}

const RECENT_AUDITS = 5
// The list endpoint returns investigations and audits together, so it fetches more and keeps the audits
const FETCHED_FOR_RECENT = 50

function AuditIllustration() {
  return (
    <svg width="176" height="148" viewBox="0 0 176 148" fill="none" aria-hidden="true" className="overflow-visible">
      <defs>
        <linearGradient id="lens-ring" x1="96" y1="44" x2="150" y2="104" gradientUnits="userSpaceOnUse">
          <stop stopColor="#52525b" />
          <stop offset="1" stopColor="#09090b" />
        </linearGradient>
        <radialGradient id="lens-glass" cx="0.35" cy="0.3" r="0.8">
          <stop stopColor="#ffffff" stopOpacity="0.95" />
          <stop offset="1" stopColor="#eef2f7" stopOpacity="0.85" />
        </radialGradient>
        <filter id="soft-shadow" x="-50%" y="-50%" width="200%" height="220%">
          <feDropShadow dx="0" dy="14" stdDeviation="12" floodColor="#0f172a" floodOpacity="0.16" />
        </filter>
      </defs>
      <rect x="32" y="22" width="88" height="112" rx="10" fill="#ffffff" stroke="#e2e8f0" transform="rotate(-6 76 78)" />
      <g filter="url(#soft-shadow)">
        <rect x="24" y="14" width="92" height="118" rx="10" fill="#ffffff" stroke="#e2e8f0" />
        <rect x="38" y="30" width="42" height="6" rx="3" fill="#0f172a" />
        <rect x="38" y="42" width="26" height="4" rx="2" fill="#cbd5e1" />
        <circle cx="44" cy="66" r="6" fill="#ecfdf5" />
        <path d="M41 66l2.2 2.2L47 64.4" stroke="#059669" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="56" y="64" width="44" height="4" rx="2" fill="#cbd5e1" />
        <circle cx="44" cy="86" r="6" fill="#fffbeb" />
        <path d="M44 82.6v4M44 89.2v.2" stroke="#d97706" strokeWidth="1.8" strokeLinecap="round" />
        <rect x="56" y="84" width="36" height="4" rx="2" fill="#fcd34d" />
        <circle cx="44" cy="106" r="6" fill="#ecfdf5" />
        <path d="M41 106l2.2 2.2L47 104.4" stroke="#059669" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="56" y="104" width="40" height="4" rx="2" fill="#cbd5e1" />
      </g>
      <g filter="url(#soft-shadow)">
        <path d="M137 101l20 20" stroke="url(#lens-ring)" strokeWidth="11" strokeLinecap="round" />
        <circle cx="118" cy="82" r="27" fill="url(#lens-glass)" stroke="url(#lens-ring)" strokeWidth="7" />
        <rect x="100" y="80" width="24" height="5" rx="2.5" fill="#f59e0b" />
        <path d="M104 70a17 17 0 0 1 12-6" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" />
      </g>
    </svg>
  )
}


function timeAgo(value: string) {
  const minutes = Math.round((Date.now() - new Date(value).getTime()) / 60000)
  if (minutes < 1) return 'just now'
  if (minutes < 60) return `${minutes} min ago`
  const hours = Math.round(minutes / 60)
  if (hours < 24) return `${hours} h ago`
  return new Date(value).toLocaleDateString()
}

export default function DashboardPage() {
  const { user } = useAuth()
  const router = useRouter()
  const workspaceId = user?.current_workspace_id || null
  const [query, setQuery] = useState('')
  const [asking, setAsking] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [recentAudits, setRecentAudits] = useState<Investigation[] | null>(null)
  const [recentError, setRecentError] = useState('')

  useEffect(() => {
    if (!workspaceId) return
    listInvestigations(workspaceId, FETCHED_FOR_RECENT)
      .then((investigations) =>
        setRecentAudits(investigations.filter((item) => item.mode === 'audit').slice(0, RECENT_AUDITS))
      )
      .catch((error) => setRecentError(error?.message || 'Could not load your audits.'))
  }, [workspaceId])

  const askSherlock = async () => {
    const request = query.trim()
    if (!workspaceId || request.length < 3) return
    setAsking(true)
    setErrorMessage('')
    try {
      const audit = await startAudit(workspaceId, request)
      router.push(`/dashboard/investigations/${audit.id}`)
    } catch (error: any) {
      setErrorMessage(error?.message || 'Sherlock could not start the audit.')
      setAsking(false)
    }
  }

  return (
    <div className="flex min-h-full flex-col px-5 pb-9 sm:px-10">
      <section className="flex flex-1 flex-col items-center justify-center py-16 text-center">
        <AuditIllustration />

        <h1 className="mt-7 text-3xl font-semibold tracking-[-0.035em] text-slate-900 sm:text-[40px] sm:leading-tight">
          What do you want to uncover?
        </h1>
        <p className="mt-4 text-[11px] font-medium tracking-[0.32em] text-slate-500">
          YOUR DOCUMENTS. A DEEPER TRUTH.
        </p>

        <div className="mt-10 flex w-full max-w-[720px] items-center gap-3 rounded-full border border-[#e4e2da] bg-white py-2.5 pl-6 pr-2.5 shadow-[0_1px_2px_rgba(15,23,42,0.05),0_22px_44px_-28px_rgba(15,23,42,0.3)] focus-within:border-slate-400">
          <input
            type="text"
            aria-label="What to audit"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') askSherlock()
            }}
            disabled={asking}
            placeholder="Test SAP access and payroll change controls for FY26"
            className="h-11 min-w-0 flex-1 bg-transparent text-[15px] text-slate-900 placeholder:text-slate-400 focus:outline-none"
          />
          <button
            aria-label="Start audit"
            onClick={askSherlock}
            disabled={asking || !workspaceId || query.trim().length < 3}
            className="flex h-[46px] w-[46px] flex-shrink-0 items-center justify-center rounded-full bg-[#0a0b0f] text-white hover:bg-slate-800 disabled:opacity-40"
          >
            {asking ? <Spinner size={16} /> : <ArrowUp size={18} strokeWidth={2} />}
          </button>
        </div>
        {errorMessage && <p role="alert" className="mt-3 text-sm text-red-600">{errorMessage}</p>}
        {!workspaceId && <p className="mt-3 text-sm text-slate-500">Select a workspace to start an audit.</p>}

        <div className="mt-[18px] flex flex-wrap items-center justify-center gap-2.5 text-[13px]">
          <button className="flex h-11 items-center gap-2 rounded-full border border-[#e4e2da] bg-white px-[18px] font-medium text-slate-900 hover:border-slate-300">
            {selectedDocuments.length} documents selected
            <ChevronDown size={14} strokeWidth={1.75} />
          </button>
          {selectedDocuments.map((name) => (
            <span key={name} className="rounded-full border border-[#e8e6df] px-3.5 py-2 text-slate-600">
              {name}
            </span>
          ))}
          <button
            aria-label="Add document"
            className="flex h-11 w-11 items-center justify-center rounded-full border border-[#e4e2da] bg-white text-slate-500 hover:border-slate-300"
          >
            <Plus size={15} strokeWidth={1.75} />
          </button>
        </div>
      </section>

      <section>
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-[15px] font-semibold text-slate-900">Recent audits</h2>
          <Link href="/dashboard/investigations" className="flex min-h-11 items-center gap-1.5 text-[13px] font-medium text-slate-900">
            View all <ArrowRight size={14} strokeWidth={1.75} />
          </Link>
        </div>
        {recentError && <p role="alert" className="text-sm text-red-700">{recentError}</p>}
        {recentAudits === null && workspaceId && !recentError && (
          <p className="flex items-center gap-2 text-sm text-slate-500"><Spinner size={14} /> Loading…</p>
        )}
        {recentAudits?.length === 0 && <p className="text-sm text-slate-500">Audits you start will appear here.</p>}
        {recentAudits && recentAudits.length > 0 && (
          <div className="divide-y divide-[#eceae4] overflow-hidden rounded-[14px] border border-[#e8e6df] bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04),0_10px_24px_-20px_rgba(15,23,42,0.22)]">
            {recentAudits.map((audit) => (
              <Link
                key={audit.id}
                href={`/dashboard/investigations/${audit.id}`}
                className="flex flex-wrap items-center gap-x-4 gap-y-2 px-[22px] py-4 transition hover:bg-slate-50 sm:grid sm:grid-cols-[minmax(0,1fr)_11rem_7rem_1rem]"
              >
                <p className="w-full truncate text-[15px] font-medium text-slate-900 sm:w-auto">{audit.question}</p>
                <span className={`flex items-center gap-1.5 justify-self-start whitespace-nowrap rounded-full px-2.5 py-0.5 text-[12.5px] font-medium ${STATUS_PILLS[audit.status] || 'bg-slate-100 text-slate-600'}`}>
                  <span className="h-1.5 w-1.5 rounded-full bg-current" />
                  {STATUS_LABELS[audit.status] || audit.status}
                </span>
                <span className="text-[13px] text-slate-500">{timeAgo(audit.created_at)}</span>
                <ChevronRight size={14} strokeWidth={1.75} className="hidden text-slate-400 sm:block" />
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
