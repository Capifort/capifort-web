'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ChevronRight, Plus } from 'lucide-react'
import { useAuth } from '@/context/auth-context'
import { Spinner } from '@/components/spinner'
import { listInvestigations, type Investigation } from '@/lib/sherlock-api'

const STATUS_LABELS: Record<string, string> = {
  starting: 'Starting',
  running: 'In progress',
  needs_input: 'Waiting for you',
  awaiting_controls: 'Needs your approval',
  in_review: 'Ready to close',
  completed: 'Closed',
  failed: 'Failed',
  cancelled: 'Cancelled',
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

function timeAgo(value: string) {
  const minutes = Math.round((Date.now() - new Date(value).getTime()) / 60000)
  if (minutes < 1) return 'just now'
  if (minutes < 60) return `${minutes} min ago`
  const hours = Math.round(minutes / 60)
  if (hours < 24) return `${hours} h ago`
  return new Date(value).toLocaleDateString()
}

export default function AuditBookPage() {
  const { user } = useAuth()
  const workspaceId = user?.current_workspace_id || null

  const [investigations, setInvestigations] = useState<Investigation[] | null>(null)
  const [errorMessage, setErrorMessage] = useState('')

  useEffect(() => {
    if (!workspaceId) return
    listInvestigations(workspaceId, 50)
      .then(setInvestigations)
      .catch((error) => setErrorMessage(error?.message || 'Could not load your audits.'))
  }, [workspaceId])

  if (!workspaceId) {
    return <p className="px-8 py-8 text-sm text-slate-400">Select a workspace to see its audits.</p>
  }

  return (
    <div className="min-h-full">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[#eceae4] bg-white px-5 pb-6 pt-7 sm:px-10">
        <div>
          <h1 className="text-2xl font-semibold tracking-[-0.022em] text-slate-900">AuditBook</h1>
          <p className="mt-1.5 text-sm text-slate-500">Every Sherlock audit in this workspace.</p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link
            href="/dashboard"
            className="flex h-11 items-center gap-2 rounded-full bg-[#0a0b0f] px-5 text-sm font-medium text-white shadow-[0_8px_20px_-10px_rgba(10,11,15,0.6)] hover:bg-slate-800"
          >
            <Plus size={15} strokeWidth={2} />
            New audit
          </Link>
        </div>
      </header>

      <div className="space-y-3 px-5 pb-10 pt-7 sm:px-10">
        {errorMessage && (
          <div role="alert" className="rounded-[14px] border border-red-100 bg-red-50 px-5 py-3 text-sm text-red-700">{errorMessage}</div>
        )}

        {investigations === null && !errorMessage && (
          <div className="flex items-center gap-2 text-sm text-slate-500">
            <Spinner size={16} /> Loading…
          </div>
        )}

        {investigations?.length === 0 && (
          <div className="flex flex-col items-center gap-2 py-14 text-center">
            <span className="h-12 w-12 rounded-full border border-dashed border-slate-300" />
            <p className="text-sm font-semibold text-slate-900">Your AuditBook is empty</p>
            <p className="max-w-md text-sm text-slate-500">Audits you start will appear here.</p>
          </div>
        )}

        {investigations && investigations.length > 0 && (
          <div className="overflow-hidden rounded-[14px] border border-[#e8e6df] bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04),0_10px_24px_-20px_rgba(15,23,42,0.22)]">
            {/* Header and rows share the same column widths. Below sm, status and time wrap under the question. */}
            <div className="hidden grid-cols-[minmax(0,1fr)_11rem_7rem_1rem] gap-4 border-b border-[#eceae4] px-[22px] py-3 text-xs font-medium uppercase tracking-wide text-slate-400 sm:grid">
              <span>Audit</span>
              <span>Status</span>
              <span>Created</span>
            </div>
            <div className="divide-y divide-[#eceae4]">
              {investigations.map((investigation) => (
                <Link
                  key={investigation.id}
                  href={`/dashboard/investigations/${investigation.id}`}
                  className="flex flex-wrap items-center gap-x-4 gap-y-2 px-[22px] py-4 transition hover:bg-slate-50 sm:grid sm:grid-cols-[minmax(0,1fr)_11rem_7rem_1rem]"
                >
                  <p className="w-full truncate text-[15px] font-medium text-slate-900 sm:w-auto">{investigation.question}</p>
                  <span className={`flex items-center gap-1.5 justify-self-start whitespace-nowrap rounded-full px-2.5 py-0.5 text-[12.5px] font-medium ${STATUS_PILLS[investigation.status] || 'bg-slate-100 text-slate-600'}`}>
                    <span className="h-1.5 w-1.5 rounded-full bg-current" />
                    {STATUS_LABELS[investigation.status] || investigation.status}
                  </span>
                  <span className="text-[12.5px] text-slate-500">{timeAgo(investigation.created_at)}</span>
                  <ChevronRight size={16} strokeWidth={1.75} className="hidden text-slate-400 sm:block" />
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
