'use client'

import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { auditTasks, hasEvidence, type AuditControl, type AuditState } from '@/lib/audit-events'

const CHIP_STYLES: Record<string, string> = {
  Effective: 'bg-emerald-50 text-emerald-700',
  Exception: 'bg-red-50 text-red-700',
  Deferred: 'bg-amber-50 text-amber-800',
  Testing: 'bg-sky-50 text-sky-700',
  Tested: 'bg-[#E9E6DD] text-slate-900',
  Proposed: 'bg-slate-100 text-slate-600',
  Approved: 'bg-slate-100 text-slate-600',
}

const CONCLUSION_LABELS = { effective: 'Effective', exception: 'Exception', deferred: 'Deferred' }

export function controlLabel(audit: AuditState, control: AuditControl) {
  const conclusion = audit.conclusions[control.id]
  if (conclusion) return CONCLUSION_LABELS[conclusion.result]
  if (!audit.isApproved) return 'Proposed'
  const tasks = auditTasks(audit).filter((task) => task.controlId === control.id)
  if (tasks.some((task) => !task.status)) return 'Testing'
  return tasks.length > 0 ? 'Tested' : 'Approved'
}

function ControlDetails({
  audit,
  control,
  onOpenEvidence,
}: {
  audit: AuditState
  control: AuditControl
  onOpenEvidence: (taskId: string) => void
}) {
  const conclusion = audit.conclusions[control.id]
  const citedTasks = auditTasks(audit).filter((task) => conclusion?.taskIds.includes(task.id) && task.summary)
  const evidenceTasks = auditTasks(audit)
    .filter((task) => task.controlId === control.id && hasEvidence(task))
    .reverse()
  return (
    <div className="space-y-3 px-2 pb-4 text-sm text-slate-900">
      {control.description && <p className="text-slate-600">{control.description}</p>}
      {control.risk && <p className="text-slate-600">Risk: {control.risk}</p>}
      {control.steps.length > 0 && (
        <ol className="list-decimal space-y-1 pl-5">
          {control.steps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
      )}
      {control.evidenceRequired.length > 0 && (
        <p className="text-slate-600">Evidence needed: {control.evidenceRequired.join(', ')}</p>
      )}
      {evidenceTasks.map((task, index) => (
        <button
          key={task.id}
          onClick={() => onOpenEvidence(task.id)}
          className="mr-2 min-h-11 rounded-full border border-[#dedbd2] bg-white px-4 font-medium hover:border-slate-400"
        >
          {index === 0 ? 'View evidence' : 'View earlier evidence'}
        </button>
      ))}
      {conclusion && (
        <div className="rounded-xl bg-[#faf9f6] p-3">
          <p className="font-medium">{conclusion.reason || 'Concluded without a note'}</p>
          {citedTasks.map((task) => (
            <p key={task.id} className="mt-1 text-slate-600">
              Evidence: {task.summary}
            </p>
          ))}
        </div>
      )}
    </div>
  )
}

export function AuditControls({
  audit,
  onOpenEvidence,
}: {
  audit: AuditState
  onOpenEvidence: (taskId: string) => void
}) {
  const [openControlId, setOpenControlId] = useState<string | null>(null)
  // Generated controls come first: nobody has reviewed them before
  const orderedControls = [...audit.controls].sort((a, b) => Number(b.isGenerated) - Number(a.isGenerated))

  return (
    <aside
      aria-label="Controls"
      className="border-t border-[#e8e6df] bg-white px-5 py-6 lg:w-[372px] lg:flex-shrink-0 lg:overflow-y-auto lg:border-l lg:border-t-0"
    >
      <div className="flex items-baseline justify-between gap-3 px-2 pb-3">
        <h2 className="text-base font-semibold text-slate-900">Controls</h2>
        {audit.controlVersion > 0 && (
          <span className="text-[13px] text-slate-600">
            Version {audit.controlVersion}, {audit.isApproved ? 'approved' : 'not approved'}
          </span>
        )}
      </div>

      {orderedControls.length === 0 && (
        <p className="border-t border-[#eceae4] px-2 pt-4 text-sm text-slate-600">
          The controls Sherlock proposes will appear here for your approval.
        </p>
      )}

      {orderedControls.map((control) => {
        const isOpen = control.id === openControlId
        const label = controlLabel(audit, control)
        return (
          <div key={control.id} className="border-t border-[#eceae4]">
            <button
              onClick={() => setOpenControlId(isOpen ? null : control.id)}
              aria-expanded={isOpen}
              className="block w-full rounded-lg px-2 py-3 text-left hover:bg-[#faf9f6]"
            >
              <span className="flex items-center gap-2">
                <span className="whitespace-nowrap text-[13px] text-slate-600">{control.id}</span>
                {control.isGenerated && <span className="text-[13px] text-amber-800">Written by Sherlock</span>}
                <span className={`ml-auto whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ${CHIP_STYLES[label]}`}>
                  {label}
                </span>
              </span>
              <span className="mt-0.5 flex items-start justify-between gap-2 text-[15px] font-medium text-slate-900">
                {control.objective}
                <ChevronDown
                  size={16}
                  strokeWidth={1.75}
                  className={`mt-1 flex-shrink-0 text-slate-400 ${isOpen ? 'rotate-180' : ''}`}
                />
              </span>
            </button>
            {isOpen && <ControlDetails audit={audit} control={control} onOpenEvidence={onOpenEvidence} />}
          </div>
        )
      })}
    </aside>
  )
}
