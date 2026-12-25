'use client'

import { useEffect, useState } from 'react'
import { AlertTriangle, FileText, X } from 'lucide-react'
import { DocumentViewer } from '@/components/document-viewer'
import { DatasetDetails } from '@/components/sherlock/dataset-details'
import { Spinner } from '@/components/spinner'
import { getFileDownloadUrl } from '@/lib/file-api'
import {
  type EvidenceCitation,
  type EvidenceItem,
  getTaskEvidence,
  type SourceFile,
  type TaskEvidence,
} from '@/lib/sherlock-api'

const REQUIREMENT_LABELS = { met: 'Met', partial: 'Partly met', missing: 'Missing' }
const REQUIREMENT_STYLES = {
  met: 'bg-emerald-50 text-emerald-700',
  partial: 'bg-amber-50 text-amber-800',
  missing: 'bg-red-50 text-red-700',
}
const STANCE_LABELS = { supports: 'Supports the control', contradicts: 'Contradicts the control', context: 'Background' }
const STANCE_STYLES = {
  supports: 'bg-emerald-50 text-emerald-700',
  contradicts: 'bg-red-50 text-red-700',
  context: 'bg-slate-100 text-slate-600',
}
const RECONCILIATION_LABELS: Record<string, string> = {
  passed: 'Agrees with the control total',
  failed: 'Does not agree with the control total',
}

type OpenedSource = SourceFile & { page: number; bbox?: number[] | null; quote?: string }

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h3 className="mb-2 text-base font-semibold">{title}</h3>
      {children}
    </section>
  )
}

function EvidenceLinks({ evidenceIds }: { evidenceIds: string[] }) {
  return (
    <span className="flex flex-wrap gap-2 text-[13px]">
      {evidenceIds.map((evidenceId) => (
        <button
          key={evidenceId}
          onClick={() => document.getElementById(`evidence-${evidenceId}`)?.scrollIntoView({ block: 'start', behavior: 'smooth' })}
          className="font-medium text-sky-700 hover:underline"
        >
          {evidenceId}
        </button>
      ))}
    </span>
  )
}

export function EvidencePanel({
  workspaceId,
  auditId,
  taskId,
  controlObjective,
  onClose,
}: {
  workspaceId: string
  auditId: string
  taskId: string
  controlObjective: string
  onClose: () => void
}) {
  const [taskEvidence, setTaskEvidence] = useState<TaskEvidence | null>(null)
  const [errorMessage, setErrorMessage] = useState('')
  const [fileError, setFileError] = useState('')
  const [openedSource, setOpenedSource] = useState<OpenedSource | null>(null)
  const [openDatasetKey, setOpenDatasetKey] = useState('')

  useEffect(() => {
    getTaskEvidence(workspaceId, auditId, taskId)
      .then(setTaskEvidence)
      .catch((error) => setErrorMessage(error?.message || 'Could not load the evidence.'))
  }, [workspaceId, auditId, taskId])

  useEffect(() => {
    // While a document is open, Escape closes the document only
    if (openedSource) return
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [openedSource, onClose])

  const downloadFile = async (file: SourceFile) => {
    setFileError('')
    try {
      const download = await getFileDownloadUrl(workspaceId, file.file_id, file.file_version_id)
      window.location.href = download.download_url
    } catch (error: any) {
      setFileError(error?.message || `Could not download ${file.file_name}.`)
    }
  }

  const openCitedFile = (citation: EvidenceCitation) => {
    const file = {
      file_id: citation.file_id!,
      file_version_id: citation.file_version_id || '',
      file_name: citation.file_name || 'Document',
    }
    // Only a source with a page can be shown; a spreadsheet downloads instead
    if (citation.page == null) return downloadFile(file)
    setOpenedSource({ ...file, page: citation.page, bbox: citation.bbox, quote: citation.quote })
  }

  const toggleDataset = (key: string) => setOpenDatasetKey(openDatasetKey === key ? '' : key)

  const renderCitation = (item: EvidenceItem, citation: EvidenceCitation, index: number) => {
    const key = `${item.evidence_id}-${index}`
    if (citation.kind === 'passage' || citation.kind === 'fact') {
      return (
        <li key={key} className="border-l-2 border-[#dedbd2] pl-3">
          <p className="break-words">
            {citation.kind === 'passage' ? `“${citation.quote}”` : `${citation.key?.replace(/_/g, ' ')}: ${citation.value}`}
          </p>
          {citation.needs_review && <p className="text-[13px] text-amber-800">This extracted value has not been reviewed.</p>}
          {citation.file_id && (
            <button onClick={() => openCitedFile(citation)} className="inline-flex items-center gap-1.5 text-left text-sky-700 hover:underline">
              <FileText size={14} strokeWidth={1.75} className="flex-shrink-0" />
              {citation.file_name}, {citation.location}
            </button>
          )}
        </li>
      )
    }
    const sourceRows = (citation.places || []).flatMap((place) => place.rows)
    const isOpen = openDatasetKey === key
    return (
      <li key={key} className="border-l-2 border-[#dedbd2] pl-3">
        {citation.places?.map((place, placeIndex) => (
          <p key={placeIndex} className="break-words">
            {place.file_name}
            {place.page != null && `, page ${place.page}`}, {place.rows.length === 1 ? 'row' : 'rows'} {place.rows.join(', ')}
          </p>
        ))}
        <button onClick={() => toggleDataset(key)} aria-expanded={isOpen} className="text-left text-sky-700 hover:underline">
          {citation.kind === 'rows'
            ? `${isOpen ? 'Hide' : 'Show'} the cited rows`
            : `${isOpen ? 'Hide' : 'Show'} the calculation (${citation.rows?.toLocaleString()} ${citation.rows === 1 ? 'row' : 'rows'})`}
        </button>
        {isOpen && (
          <DatasetDetails
            workspaceId={workspaceId}
            auditId={auditId}
            datasetId={citation.dataset_id!}
            sourceRows={sourceRows}
            onOpenFile={downloadFile}
          />
        )}
      </li>
    )
  }

  return (
    <div className="fixed inset-0 z-40 flex justify-end bg-slate-900/40" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Evidence"
        className="flex h-full w-full max-w-[760px] flex-col bg-white text-[15px] leading-6 text-slate-900 shadow-xl"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="flex items-start gap-3 border-b border-[#e8e6df] px-5 py-4 sm:px-7">
          <div className="min-w-0 flex-1">
            <p className="text-[13px] text-slate-600">Evidence{taskEvidence?.control_id && ` for ${taskEvidence.control_id}`}</p>
            <h2 className="text-lg font-semibold">{controlObjective || 'Evidence collected by Sherlock'}</h2>
          </div>
          <button autoFocus onClick={onClose} aria-label="Close evidence" className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100">
            <X size={18} strokeWidth={1.75} />
          </button>
        </header>

        {fileError && <p role="alert" className="bg-red-50 px-5 py-2.5 text-sm text-red-700 sm:px-7">{fileError}</p>}

        <div className="min-h-0 flex-1 space-y-8 overflow-y-auto px-5 py-6 sm:px-7">
          {errorMessage && <p role="alert" className="text-red-700">{errorMessage}</p>}
          {!taskEvidence && !errorMessage && (
            <p className="flex items-center gap-2 text-slate-600">
              <Spinner size={16} /> Loading evidence…
            </p>
          )}
          {taskEvidence && (
            <>
              <p>{taskEvidence.summary}</p>

              <Section title="What the control needs">
                <ul className="divide-y divide-[#eceae4] border-y border-[#eceae4]">
                  {taskEvidence.requirements.map((requirement) => (
                    <li key={requirement.number} className="space-y-1 py-3">
                      <div className="flex items-start justify-between gap-3">
                        <span className="font-medium">{requirement.requirement}</span>
                        <span className={`whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ${REQUIREMENT_STYLES[requirement.status]}`}>
                          {REQUIREMENT_LABELS[requirement.status]}
                        </span>
                      </div>
                      {requirement.note && <p className="text-sm text-slate-600">{requirement.note}</p>}
                      <EvidenceLinks evidenceIds={requirement.evidence_ids} />
                    </li>
                  ))}
                </ul>
              </Section>

              <Section title="Evidence">
                <ul className="divide-y divide-[#eceae4] border-y border-[#eceae4]">
                  {taskEvidence.evidence.map((item) => (
                    <li key={item.evidence_id} id={`evidence-${item.evidence_id}`} className="space-y-2 py-4">
                      <div className="flex items-center gap-2 text-[13px]">
                        <span className="font-medium">{item.evidence_id}</span>
                        <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${STANCE_STYLES[item.stance]}`}>
                          {STANCE_LABELS[item.stance]}
                        </span>
                      </div>
                      <p className="break-words">{item.statement}</p>
                      {item.unverified_numbers.length > 0 && (
                        <p className="flex items-start gap-1.5 text-sm text-amber-800">
                          <AlertTriangle size={14} strokeWidth={1.75} className="mt-1 flex-shrink-0" />
                          Check against the source. Not found in what was cited: {item.unverified_numbers.join(', ')}
                        </p>
                      )}
                      <ul className="space-y-2 text-sm">{item.citations.map((citation, index) => renderCitation(item, citation, index))}</ul>
                    </li>
                  ))}
                </ul>
              </Section>

              {taskEvidence.inconsistencies.length > 0 && (
                <Section title="Sources that disagree">
                  <ul className="space-y-3">
                    {taskEvidence.inconsistencies.map((inconsistency, index) => (
                      <li key={index}>
                        <p>{inconsistency.description}</p>
                        <EvidenceLinks evidenceIds={inconsistency.evidence_ids} />
                      </li>
                    ))}
                  </ul>
                </Section>
              )}

              {taskEvidence.missing.length > 0 && (
                <Section title="Ask the client for">
                  <ul className="list-disc space-y-2 pl-5">
                    {taskEvidence.missing.map((missing, index) => (
                      <li key={index}>
                        {missing.what}
                        <p className="text-sm text-slate-600">{missing.why}</p>
                      </li>
                    ))}
                  </ul>
                </Section>
              )}

              {taskEvidence.datasets.length > 0 && (
                <Section title="Data used">
                  <ul className="divide-y divide-[#eceae4] border-y border-[#eceae4]">
                    {taskEvidence.datasets.map((dataset) => (
                      <li key={dataset.dataset_id} className="py-3">
                        <button
                          onClick={() => toggleDataset(dataset.dataset_id)}
                          aria-expanded={openDatasetKey === dataset.dataset_id}
                          className="text-left text-sky-700 hover:underline"
                        >
                          {dataset.description}
                        </button>
                        <p className="text-sm text-slate-600">
                          {dataset.rows.toLocaleString()} {dataset.rows === 1 ? 'row' : 'rows'}.{' '}
                          {RECONCILIATION_LABELS[dataset.reconciliation.status] || 'Not reconciled to a control total'}
                        </p>
                        {openDatasetKey === dataset.dataset_id && (
                          <DatasetDetails workspaceId={workspaceId} auditId={auditId} datasetId={dataset.dataset_id} onOpenFile={downloadFile} />
                        )}
                      </li>
                    ))}
                  </ul>
                </Section>
              )}
            </>
          )}
        </div>
      </div>

      {openedSource && (
        <div onClick={(event) => event.stopPropagation()}>
          <DocumentViewer
            workspaceId={workspaceId}
            file={{ id: openedSource.file_id, name: openedSource.file_name }}
            focus={{
              page: openedSource.page,
              bbox: openedSource.bbox,
              versionId: openedSource.file_version_id || null,
              terms: openedSource.quote ? [openedSource.quote] : [],
            }}
            citedVersionId={openedSource.file_version_id}
            onClose={() => setOpenedSource(null)}
          />
        </div>
      )}
    </div>
  )
}
