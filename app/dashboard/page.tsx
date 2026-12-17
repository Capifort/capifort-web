'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  ArrowUp, ArrowRight, ChevronDown, Plus,
} from 'lucide-react'
import { useAuth } from '@/context/auth-context'
import { Spinner } from '@/components/spinner'
import { createInvestigation, listInvestigations, type Investigation } from '@/lib/sherlock-api'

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
  in_review: 'Ready for review',
  completed: 'Completed',
  failed: 'Failed',
  cancelled: 'Cancelled',
  draft: 'Draft',
}

const STATUS_COLORS: Record<string, string> = {
  interpreting: 'text-sky-700',
  planning: 'text-sky-700',
  starting: 'text-sky-700',
  running: 'text-sky-700',
  clarifying: 'text-amber-800',
  awaiting_approval: 'text-amber-800',
  paused: 'text-amber-800',
  in_review: 'text-emerald-700',
  completed: 'text-emerald-700',
  failed: 'text-red-700',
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
  const [recentInvestigations, setRecentInvestigations] = useState<Investigation[] | null>(null)

  useEffect(() => {
    if (!workspaceId) return
    listInvestigations(workspaceId, 3)
      .then(setRecentInvestigations)
      .catch(() => setRecentInvestigations([]))
  }, [workspaceId])

  const askSherlock = async () => {
    const question = query.trim()
    if (!workspaceId || question.length < 3) return
    setAsking(true)
    setErrorMessage('')
    try {
      const investigation = await createInvestigation(workspaceId, question)
      router.push(`/dashboard/investigations/${investigation.id}`)
    } catch (error: any) {
      setErrorMessage(error?.message || 'Sherlock could not take the question.')
      setAsking(false)
    }
  }

  return (
    <div className="flex min-h-full flex-col px-5 pb-9 sm:px-10">
      <section className="flex flex-1 flex-col items-center justify-center py-16 text-center">
        <div
          aria-hidden="true"
          className="h-24 w-24 rounded-full bg-[radial-gradient(circle_at_34%_30%,#52525b,#09090b_68%)] shadow-[0_30px_60px_-15px_rgba(15,23,42,0.42)]"
        />

        <h1 className="mt-9 text-3xl font-semibold tracking-[-0.035em] text-slate-900 sm:text-[40px] sm:leading-tight">
          What do you want to uncover?
        </h1>
        <p className="mt-4 text-[11px] font-medium tracking-[0.32em] text-slate-500">
          YOUR DOCUMENTS. A DEEPER TRUTH.
        </p>

        <div className="mt-10 flex w-full max-w-[720px] items-center gap-3 rounded-full border border-[#e4e2da] bg-white py-2.5 pl-6 pr-2.5 shadow-[0_1px_2px_rgba(15,23,42,0.05),0_22px_44px_-28px_rgba(15,23,42,0.3)] focus-within:border-slate-400">
          <input
            type="text"
            aria-label="Your question"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') askSherlock()
            }}
            disabled={asking}
            placeholder="Which vendor bank changes were followed by a payment?"
            className="h-11 min-w-0 flex-1 bg-transparent text-[15px] text-slate-900 placeholder:text-slate-400 focus:outline-none"
          />
          <button
            aria-label="Ask Sherlock"
            onClick={askSherlock}
            disabled={asking || !workspaceId || query.trim().length < 3}
            className="flex h-[46px] w-[46px] flex-shrink-0 items-center justify-center rounded-full bg-[#0a0b0f] text-white hover:bg-slate-800 disabled:opacity-40"
          >
            {asking ? <Spinner size={16} /> : <ArrowUp size={18} strokeWidth={2} />}
          </button>
        </div>
        {errorMessage && <p role="alert" className="mt-3 text-sm text-red-600">{errorMessage}</p>}
        {!workspaceId && <p className="mt-3 text-sm text-slate-500">Select a workspace to ask Sherlock.</p>}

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
          <h2 className="text-[15px] font-semibold text-slate-900">Recent investigations</h2>
          <Link href="/dashboard/investigations" className="flex min-h-11 items-center gap-1.5 text-[13px] font-medium text-slate-900">
            View all <ArrowRight size={14} strokeWidth={1.75} />
          </Link>
        </div>
        {recentInvestigations === null && workspaceId && (
          <p className="flex items-center gap-2 text-sm text-slate-500"><Spinner size={14} /> Loading…</p>
        )}
        {recentInvestigations?.length === 0 && (
          <p className="text-sm text-slate-500">Questions you ask Sherlock will appear here.</p>
        )}
        <div className="grid gap-3.5 md:grid-cols-3">
          {recentInvestigations?.map((investigation) => (
            <Link
              key={investigation.id}
              href={`/dashboard/investigations/${investigation.id}`}
              className="flex flex-col gap-3.5 rounded-[14px] border border-[#e8e6df] bg-white px-5 py-[18px] transition hover:-translate-y-px hover:border-[#c9c6bd]"
            >
              <span className={`flex items-center gap-2 text-[12.5px] font-medium ${STATUS_COLORS[investigation.status] || 'text-slate-600'}`}>
                <span className="h-1.5 w-1.5 rounded-full bg-current" />
                {STATUS_LABELS[investigation.status] || investigation.status}
                <span className="font-normal text-slate-500">· {timeAgo(investigation.created_at)}</span>
              </span>
              <span className="line-clamp-2 text-sm font-medium leading-relaxed text-slate-900">{investigation.question}</span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  )
}
