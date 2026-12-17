'use client'

import { useEffect, useState } from 'react'
import { AlertTriangle } from 'lucide-react'
import { Spinner } from '@/components/spinner'
import { listCases, type CaseList, type FindingSentence, type FindingsDraft } from '@/lib/sherlock-api'

const CASE_STATUS_LABELS: Record<string, string> = {
  evidence_backed: 'Conflict shown',
  needs_info: 'Needs info',
  candidate: 'Candidate',
}

const CASE_STATUS_STYLES: Record<string, string> = {
  evidence_backed: 'bg-red-50 text-red-700',
  needs_info: 'bg-amber-50 text-amber-700',
  candidate: 'bg-slate-100 text-slate-600',
}

const RISK_BAND_STYLES: Record<string, string> = {
  high: 'bg-red-50 text-red-700',
  medium: 'bg-amber-50 text-amber-700',
  low: 'bg-slate-100 text-slate-600',
}

// These columns get a pill or are already shown elsewhere in the row
const PILL_COLUMNS = ['case_status', 'risk_band']

function columnLabel(column: string) {
  return column.replace(/^match_/, 'change ').replace(/_/g, ' ')
}

function cellText(value: unknown) {
  if (value === null || value === undefined || value === '') return '—'
  if (Array.isArray(value)) return value.length ? value.join(', ') : '—'
  return String(value)
}

function Pill({ text, className }: { text: string; className: string }) {
  return <span className={`whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-medium ${className}`}>{text}</span>
}

export function CaseReview({
  workspaceId,
  investigationId,
  submitting,
  onSubmit,
}: {
  workspaceId: string
  investigationId: string
  submitting: boolean
  onSubmit: (confirmedCaseIds: string[]) => void
}) {
  const [caseList, setCaseList] = useState<CaseList | null>(null)
  const [loadError, setLoadError] = useState('')
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [confirming, setConfirming] = useState(false)
  const [statusFilter, setStatusFilter] = useState('all')
  const [openedId, setOpenedId] = useState<string | null>(null)

  useEffect(() => {
    listCases(workspaceId, investigationId)
      .then(setCaseList)
      .catch((error: any) => setLoadError(error?.message || 'Could not load the cases.'))
  }, [workspaceId, investigationId])

  if (loadError) {
    return (
      <div className="flex items-center gap-2 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">
        <AlertTriangle size={14} /> {loadError}
      </div>
    )
  }
  if (!caseList) {
    return (
      <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-500">
        <Spinner size={14} /> Loading the cases to review…
      </div>
    )
  }

  const caseIds = caseList.cases.map((row) => String(row.case_id))
  const detailColumns = caseList.columns.filter((column) => column !== 'case_id' && !PILL_COLUMNS.includes(column))
  const toggle = (caseId: string) =>
    setSelectedIds((current) => (current.includes(caseId) ? current.filter((id) => id !== caseId) : [...current, caseId]))

  const statusCounts: Record<string, number> = {}
  caseList.cases.forEach((row) => {
    const status = String(row.case_status || '')
    if (status) statusCounts[status] = (statusCounts[status] || 0) + 1
  })
  const filters = [
    { id: 'all', label: `All ${caseList.cases.length}` },
    ...Object.entries(statusCounts).map(([status, count]) => ({ id: status, label: `${CASE_STATUS_LABELS[status] || status} ${count}` })),
    { id: 'confirmed', label: `Confirmed ${selectedIds.length}` },
  ]
  const visibleCases = caseList.cases.filter((row) => {
    if (statusFilter === 'all') return true
    if (statusFilter === 'confirmed') return selectedIds.includes(String(row.case_id))
    return String(row.case_status) === statusFilter
  })
  const visibleIds = visibleCases.map((row) => String(row.case_id))
  const allVisibleSelected = visibleIds.length > 0 && visibleIds.every((id) => selectedIds.includes(id))
  const toggleVisible = () =>
    setSelectedIds((current) =>
      allVisibleSelected ? current.filter((id) => !visibleIds.includes(id)) : Array.from(new Set([...current, ...visibleIds]))
    )
  const openedCase = caseList.cases.find((row) => String(row.case_id) === openedId) || caseList.cases[0]
  const openedCaseId = openedCase ? String(openedCase.case_id) : ''
  const openedStatus = String(openedCase?.case_status || '')
  const openedBand = String(openedCase?.risk_band || '')

  const submitLabel = selectedIds.length ? `Generate findings from ${selectedIds.length} of ${caseList.total} cases` : 'Finish with no findings'

  return (
    <section aria-label="Exception register" className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold text-slate-900">Exception register</h2>
        <p className="mt-1 text-sm text-slate-600">
          {caseList.total} {caseList.total === 1 ? 'case' : 'cases'} · {selectedIds.length} confirmed
          {caseList.total > caseList.cases.length && ` · showing the ${caseList.cases.length} with the highest risk`}
        </p>
        <p className="mt-1 text-[13px] text-slate-500">
          {caseList.total
            ? 'Confirm the cases that are real exceptions. Sherlock drafts findings only from the cases you confirm.'
            : 'Sherlock found no cases. Finish the review to close this run with no findings.'}
        </p>
      </div>

      {caseList.cases.length > 0 && (
        <>
          <div className="flex flex-wrap gap-2 text-[13px]">
            {filters.map((filter) => (
              <button
                key={filter.id}
                onClick={() => setStatusFilter(filter.id)}
                aria-pressed={statusFilter === filter.id}
                className={`h-11 rounded-full border px-4 font-medium ${
                  statusFilter === filter.id ? 'border-[#111729] bg-[#111729] text-white' : 'border-[#e3e1d9] bg-white text-slate-600'
                }`}
              >
                {filter.label}
              </button>
            ))}
          </div>

          <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
            <div className="max-h-[36rem] overflow-auto rounded-2xl border border-[#e7e6e1] bg-white">
              <table className="w-full min-w-max border-collapse text-[13px]">
                <thead className="sticky top-0 bg-white text-left text-xs text-slate-500">
                  <tr>
                    <th className="px-4 py-3.5">
                      <input
                        id="select-all-cases"
                        type="checkbox"
                        aria-label="Confirm every case shown"
                        checked={allVisibleSelected}
                        onChange={toggleVisible}
                        className="accent-slate-900"
                      />
                    </th>
                    <th className="px-3 py-3.5 font-medium">Case</th>
                    <th className="px-3 py-3.5 font-medium">Status</th>
                    {caseList.columns.includes('risk_band') && <th className="px-3 py-3.5 font-medium">Risk</th>}
                    {detailColumns.map((column) => (
                      <th key={column} className="whitespace-nowrap px-3 py-3.5 font-medium capitalize">
                        {columnLabel(column)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {visibleCases.map((row) => {
                    const caseId = String(row.case_id)
                    const status = String(row.case_status || '')
                    const band = String(row.risk_band || '')
                    const opened = caseId === openedCaseId
                    return (
                      <tr
                        key={caseId}
                        onClick={() => setOpenedId(caseId)}
                        className={`cursor-pointer border-t border-[#eeede8] hover:bg-[#faf9f6] ${opened ? 'bg-[#faf9f6]' : ''}`}
                      >
                        <td
                          className={`px-4 py-3.5 ${opened ? 'shadow-[inset_3px_0_0_#111729]' : ''}`}
                          onClick={(event) => event.stopPropagation()}
                        >
                          <input
                            id={`case-${caseId}`}
                            type="checkbox"
                            aria-label={`Confirm case ${caseId}`}
                            checked={selectedIds.includes(caseId)}
                            onChange={() => toggle(caseId)}
                            className="accent-slate-900"
                          />
                        </td>
                        <td className="px-3 py-3.5">
                          <button onClick={() => setOpenedId(caseId)} aria-pressed={opened} className="font-medium text-slate-900">
                            {caseId}
                          </button>
                        </td>
                        <td className="px-3 py-3.5">
                          <Pill text={CASE_STATUS_LABELS[status] || status} className={CASE_STATUS_STYLES[status] || 'bg-slate-100 text-slate-600'} />
                        </td>
                        {caseList.columns.includes('risk_band') && (
                          <td className="px-3 py-3.5">
                            <Pill text={`${band} · ${cellText(row.risk_score)}`} className={RISK_BAND_STYLES[band] || 'bg-slate-100 text-slate-600'} />
                          </td>
                        )}
                        {detailColumns.map((column) => (
                          <td key={column} className="whitespace-nowrap px-3 py-3.5 tabular-nums text-slate-700">
                            {cellText(row[column])}
                          </td>
                        ))}
                      </tr>
                    )
                  })}
                </tbody>
              </table>
              {visibleCases.length === 0 && (
                <p className="border-t border-[#eeede8] px-4 py-6 text-sm text-slate-500">No cases under this filter.</p>
              )}
            </div>

            <aside aria-label="Selected case" className="rounded-[18px] border border-[#e7e6e1] bg-white p-6 shadow-[0_18px_40px_-34px_rgba(17,23,41,0.35)]">
              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <h3 className="text-base font-semibold text-slate-900">{openedCaseId}</h3>
                <div className="flex gap-1.5">
                  {openedStatus && (
                    <Pill text={CASE_STATUS_LABELS[openedStatus] || openedStatus} className={CASE_STATUS_STYLES[openedStatus] || 'bg-slate-100 text-slate-600'} />
                  )}
                  {openedBand && (
                    <Pill text={`Risk ${cellText(openedCase.risk_score)} · ${openedBand}`} className={RISK_BAND_STYLES[openedBand] || 'bg-slate-100 text-slate-600'} />
                  )}
                </div>
              </div>
              <dl className="mt-4 border-t border-[#eeede8]">
                {detailColumns.map((column) => (
                  <div key={column} className="flex flex-wrap gap-x-4 gap-y-1 border-b border-[#eeede8] py-3 text-[13.5px]">
                    <dt className="w-32 capitalize text-slate-500">{columnLabel(column)}</dt>
                    <dd className="min-w-0 flex-1 break-words tabular-nums text-slate-900">{cellText(openedCase[column])}</dd>
                  </div>
                ))}
              </dl>
              <button
                onClick={() => toggle(openedCaseId)}
                disabled={confirming || submitting}
                className={`mt-5 h-11 rounded-full px-5 text-sm font-semibold disabled:opacity-40 ${
                  selectedIds.includes(openedCaseId)
                    ? 'border border-[#e3e1d9] bg-white text-slate-900 hover:border-slate-300'
                    : 'bg-[#111729] text-white hover:bg-slate-800'
                }`}
              >
                {selectedIds.includes(openedCaseId) ? 'Remove confirmation' : 'Confirm exception'}
              </button>
            </aside>
          </div>
        </>
      )}

      <div className="flex flex-wrap items-center justify-end gap-2">
        {confirming ? (
          <>
            <p className="mr-auto text-xs text-slate-600">
              {selectedIds.length
                ? `Draft findings from ${selectedIds.length} confirmed ${selectedIds.length === 1 ? 'case' : 'cases'}? The review can't be changed afterwards.`
                : "Close this run with no findings? The review can't be changed afterwards."}
            </p>
            <button
              onClick={() => setConfirming(false)}
              disabled={submitting}
              className="rounded-full border border-slate-200 bg-white px-5 py-3 text-sm font-medium text-slate-700 hover:border-slate-300 disabled:opacity-40"
            >
              Back
            </button>
            <button
              onClick={() => onSubmit(selectedIds)}
              disabled={submitting}
              className="rounded-full bg-slate-900 px-5 py-3 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-40"
            >
              {submitting ? 'Submitting…' : selectedIds.length ? 'Draft findings' : 'Close with no findings'}
            </button>
          </>
        ) : (
          <button
            onClick={() => setConfirming(true)}
            className="rounded-full bg-slate-900 px-5 py-3 text-sm font-medium text-white hover:bg-slate-800"
          >
            {submitLabel}
          </button>
        )}
      </div>
    </section>
  )
}

const FINDING_ROWS = ['cause', 'effect', 'recommendation'] as const

function CitedSentences({ sentences, references }: { sentences: FindingSentence[]; references: Record<string, string> }) {
  return (
    <ul className="space-y-1">
      {sentences.map((sentence, index) => (
        <li key={index}>
          {sentence.text}
          {sentence.refs.map((ref) => (
            <sup
              key={ref}
              title={references[ref] || ref}
              className="ml-1 cursor-help rounded bg-indigo-50 px-1.5 py-px text-[11px] font-semibold text-indigo-700"
            >
              {ref}
            </sup>
          ))}
        </li>
      ))}
    </ul>
  )
}

function FindingRow({ label, suggested, children }: { label: string; suggested?: boolean; children: React.ReactNode }) {
  return (
    <div className="flex flex-wrap gap-x-6 gap-y-2 border-t border-[#eeede8] py-[18px]">
      <dt className="w-[150px] text-sm capitalize text-slate-600">
        {label}
        {suggested && <span className="block text-[12.5px] normal-case text-violet-700">Sherlock&apos;s suggestion</span>}
      </dt>
      <dd className={`min-w-0 flex-1 basis-[300px] ${suggested ? 'text-slate-600' : 'text-slate-900'}`}>{children}</dd>
    </div>
  )
}

export function FindingsCard({ draft }: { draft: FindingsDraft }) {
  const [openedGroup, setOpenedGroup] = useState<string | null>(null)
  const finding = draft.findings.find((item) => item.group === openedGroup) || draft.findings[0]

  if (!finding) {
    return (
      <p className="rounded-2xl border border-[#e7e6e1] bg-white p-[22px] text-sm text-slate-500">No findings were drafted.</p>
    )
  }

  const citedRefs = Array.from(new Set([...finding.condition, ...finding.criteria].flatMap((sentence) => sentence.refs)))
  const otherFindings = draft.findings.filter((item) => item.group !== finding.group)

  return (
    <div className="flex max-w-[1120px] flex-wrap items-start gap-[22px]">
      <article className="min-w-0 flex-[999_1_500px] rounded-[18px] border border-[#e7e6e1] bg-white px-[30px] py-7 shadow-[0_18px_40px_-34px_rgba(17,23,41,0.35)]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs font-medium uppercase tracking-[0.18em] text-slate-500">Finding {finding.group}</span>
          <Pill text="Draft · needs reviewer sign-off" className="bg-amber-50 text-amber-800" />
        </div>
        <h2 className="mb-[22px] mt-3.5 font-serif text-2xl leading-snug text-slate-900 sm:text-[32px] sm:leading-[1.36]">
          {finding.title}
        </h2>
        <dl className="text-[15.5px] leading-[1.75]">
          <FindingRow label="Condition">
            <CitedSentences sentences={finding.condition} references={draft.references} />
          </FindingRow>
          <FindingRow label="Criteria">
            <CitedSentences sentences={finding.criteria} references={draft.references} />
          </FindingRow>
          {FINDING_ROWS.map((field) => (
            <FindingRow key={field} label={field} suggested={draft.suggested_fields.includes(field)}>
              {finding[field]}
            </FindingRow>
          ))}
        </dl>
      </article>

      {(citedRefs.length > 0 || otherFindings.length > 0) && (
        <aside className="flex-[1_1_320px] space-y-5">
          {citedRefs.length > 0 && (
            <div className="rounded-[18px] border border-[#e7e6e1] bg-white p-6">
              <h2 className="text-base font-semibold text-slate-900">Cited evidence</h2>
              <ul className="mt-4 space-y-4">
                {citedRefs.map((ref) => (
                  <li key={ref} className="flex items-start gap-3.5">
                    <span className="flex h-7 min-w-8 items-center justify-center rounded-md bg-indigo-50 px-1.5 text-xs font-semibold text-indigo-700">
                      {ref}
                    </span>
                    <span className="min-w-0 break-words pt-1 text-sm font-medium text-slate-900">{draft.references[ref] || ref}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {otherFindings.length > 0 && (
            <div className="rounded-[18px] border border-[#e7e6e1] bg-white p-6">
              <h2 className="text-base font-semibold text-slate-900">Other findings</h2>
              <ul className="mt-2">
                {otherFindings.map((item) => (
                  <li key={item.group}>
                    <button onClick={() => setOpenedGroup(item.group)} className="w-full py-2.5 text-left hover:underline">
                      <span className="block text-sm font-medium leading-relaxed text-slate-900">{item.title}</span>
                      <span className="mt-1 block text-[12.5px] text-slate-500">{item.group} · draft</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </aside>
      )}
    </div>
  )
}
