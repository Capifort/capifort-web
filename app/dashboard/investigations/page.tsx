'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ChevronRight, FlaskConical, Plus } from 'lucide-react'
import { useAuth } from '@/context/auth-context'
import { Spinner } from '@/components/spinner'
import { addPlan, createInvestigation, listInvestigations, type Investigation } from '@/lib/sherlock-api'

const STATUS_LABELS: Record<string, string> = {
  draft: 'Draft',
  interpreting: 'Reading your question',
  clarifying: 'Needs your answers',
  planning: 'Drafting the plan',
  awaiting_approval: 'Awaiting approval',
  starting: 'Starting',
  running: 'In progress',
  paused: 'Paused',
  needs_input: 'Waiting for you',
  awaiting_controls: 'Needs your approval',
  in_review: 'Ready for review',
  completed: 'Completed',
  failed: 'Failed',
  cancelled: 'Cancelled',
}

const STATUS_PILLS: Record<string, string> = {
  interpreting: 'bg-sky-50 text-sky-700',
  planning: 'bg-sky-50 text-sky-700',
  starting: 'bg-sky-50 text-sky-700',
  running: 'bg-sky-50 text-sky-700',
  clarifying: 'bg-slate-100 text-slate-600',
  awaiting_approval: 'bg-amber-50 text-amber-800',
  paused: 'bg-amber-50 text-amber-800',
  needs_input: 'bg-amber-50 text-amber-800',
  awaiting_controls: 'bg-amber-50 text-amber-800',
  in_review: 'bg-emerald-50 text-emerald-700',
  completed: 'bg-emerald-50 text-emerald-700',
  failed: 'bg-red-50 text-red-700',
}

const SHOW_TEST_BUTTON = process.env.NODE_ENV === 'development'

const TEST_QUESTION = 'Test: vendor bank changes paid within 72 hours'
const TEST_STEPS = [
  { key: 's1', title: 'Retrieve payments', type: 'retrieve_population', agent: 'data_investigator' },
  { key: 's2', title: 'Retrieve bank changes', type: 'retrieve_population', agent: 'data_investigator' },
  { key: 's3', title: 'Correlate payments and changes', type: 'correlate', agent: 'control_tester', after: ['s1', 's2'] },
  {
    key: 's4',
    title: 'Draft findings',
    type: 'draft_findings',
    agent: 'finding_generator',
    after: ['s3'],
    gate: 'after_review',
  },
]

function timeAgo(value: string) {
  const minutes = Math.round((Date.now() - new Date(value).getTime()) / 60000)
  if (minutes < 1) return 'just now'
  if (minutes < 60) return `${minutes} min ago`
  const hours = Math.round(minutes / 60)
  if (hours < 24) return `${hours} h ago`
  return new Date(value).toLocaleDateString()
}

export default function InvestigationsPage() {
  const { user } = useAuth()
  const router = useRouter()
  const workspaceId = user?.current_workspace_id || null

  const [investigations, setInvestigations] = useState<Investigation[] | null>(null)
  const [errorMessage, setErrorMessage] = useState('')
  const [creating, setCreating] = useState(false)

  useEffect(() => {
    if (!workspaceId) return
    listInvestigations(workspaceId, 50)
      .then(setInvestigations)
      .catch((error) => setErrorMessage(error?.message || 'Could not load investigations.'))
  }, [workspaceId])

  const createTestInvestigation = async () => {
    if (!workspaceId) return
    setCreating(true)
    setErrorMessage('')
    try {
      const investigation = await createInvestigation(workspaceId, TEST_QUESTION, false)
      await addPlan(workspaceId, investigation.id, TEST_STEPS)
      router.push(`/dashboard/investigations/${investigation.id}`)
    } catch (error: any) {
      setErrorMessage(error?.message || 'Could not create the test investigation.')
      setCreating(false)
    }
  }

  if (!workspaceId) {
    return <p className="px-8 py-8 text-sm text-slate-400">Select a workspace to see its investigations.</p>
  }

  return (
    <div className="min-h-full">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[#eceae4] bg-white px-5 pb-6 pt-7 sm:px-10">
        <div>
          <h1 className="text-2xl font-semibold tracking-[-0.022em] text-slate-900">AuditBook</h1>
          <p className="mt-1.5 text-sm text-slate-500">Every Sherlock investigation in this workspace.</p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          {SHOW_TEST_BUTTON && (
            <button
              onClick={createTestInvestigation}
              disabled={creating}
              className="flex h-11 items-center gap-2 rounded-full border border-[#dedbd2] bg-white px-5 text-sm font-medium text-slate-900 hover:border-slate-300 disabled:opacity-40"
            >
              {creating ? <Spinner size={14} /> : <FlaskConical size={15} strokeWidth={1.75} />}
              New test investigation
            </button>
          )}
          <Link
            href="/dashboard"
            className="flex h-11 items-center gap-2 rounded-full bg-[#0a0b0f] px-5 text-sm font-medium text-white shadow-[0_8px_20px_-10px_rgba(10,11,15,0.6)] hover:bg-slate-800"
          >
            <Plus size={15} strokeWidth={2} />
            New investigation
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
            <p className="max-w-md text-sm text-slate-500">Investigations you start will appear here.</p>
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
