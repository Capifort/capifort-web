'use client'

import { type FormEvent, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { AlertTriangle, ChevronLeft, Download } from 'lucide-react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { AuditControls } from '@/components/sherlock/audit-controls'
import { EvidencePanel } from '@/components/sherlock/evidence-panel'
import { WorkpaperCard } from '@/components/sherlock/workpaper-card'
import { applyAuditEvent, type AuditEntry, type AuditTask, auditTasks, emptyAudit, hasEvidence, openControls } from '@/lib/audit-events'
import {
  approveControls,
  cancelInvestigation,
  closeAudit,
  type Investigation,
  sendAuditMessage,
  streamInvestigationEvents,
} from '@/lib/sherlock-api'

const STATUS_LABELS: Record<string, string> = {
  starting: 'Starting',
  running: 'Working',
  needs_input: 'Waiting for you',
  awaiting_controls: 'Needs your approval',
  in_review: 'Ready to close',
  completed: 'Closed',
  failed: 'Failed',
  cancelled: 'Cancelled',
}

const STATUS_STYLES: Record<string, string> = {
  starting: 'bg-sky-50 text-sky-700',
  running: 'bg-sky-50 text-sky-700',
  needs_input: 'bg-amber-50 text-amber-800',
  awaiting_controls: 'bg-amber-50 text-amber-800',
  failed: 'bg-red-50 text-red-700',
}

const FINISHED_STATUSES = ['completed', 'failed', 'cancelled']
const RECONNECT_MS = 1000
// Scroll with new text only while the reader is already near the end
const FOLLOW_DISTANCE_PX = 160

function TaskRow({ task, onOpenEvidence }: { task: AuditTask; onOpenEvidence: (taskId: string) => void }) {
  const statusText = !task.status ? 'Running' : task.status === 'completed' ? 'Done' : task.status.replace('_', ' ')
  return (
    <li className="flex flex-wrap items-baseline gap-x-3 gap-y-1 border-b border-[#eceae4] px-4 py-2.5 last:border-b-0">
      {task.controlId && <span className="w-28 flex-shrink-0 text-[13px] font-medium text-slate-900">{task.controlId}</span>}
      <span className="min-w-0 flex-1 basis-52 text-sm text-slate-600">
        {task.summary || task.capability.replace(/[._]/g, ' ')}
        {hasEvidence(task) && (
          <button onClick={() => onOpenEvidence(task.id)} className="ml-2 font-medium text-sky-700 hover:underline">
            View evidence
          </button>
        )}
      </span>
      <span
        className={`text-[13px] font-medium ${
          !task.status ? 'animate-pulse text-sky-700 motion-reduce:animate-none' : task.status === 'completed' ? 'text-slate-900' : 'text-red-700'
        }`}
      >
        {statusText}
      </span>
    </li>
  )
}

function TurnEntry({ entry }: { entry: AuditEntry }) {
  return (
    <div className="space-y-2.5">
      {(entry.isLive || entry.thinking) && (
        // The key changes when the turn ends, so the panel closes itself
        <details key={entry.isLive ? 'live' : 'done'} open={entry.isLive} className="text-[13px] text-slate-600">
          <summary className={`cursor-pointer ${entry.isLive ? 'font-medium text-sky-700' : ''}`}>Thinking</summary>
          {entry.thinking && (
            <p className="mt-1.5 whitespace-pre-wrap border-l border-[#e8e6df] pl-4 leading-5">{entry.thinking}</p>
          )}
        </details>
      )}
      {entry.text && (
        <div className="space-y-3 break-words [&_a]:underline [&_h1]:font-semibold [&_h2]:font-semibold [&_h3]:font-semibold [&_li]:my-1 [&_ol]:list-decimal [&_ol]:pl-5 [&_table]:block [&_table]:overflow-x-auto [&_td]:border-t [&_td]:border-[#e8e6df] [&_td]:py-1.5 [&_td]:pr-4 [&_th]:pr-4 [&_th]:text-left [&_ul]:list-disc [&_ul]:pl-5">
          <ReactMarkdown remarkPlugins={[remarkGfm]}>{entry.text}</ReactMarkdown>
        </div>
      )}
    </div>
  )
}

function AuditorMessage({ text }: { text: string }) {
  return (
    <div className="ml-auto w-fit max-w-[78%] whitespace-pre-wrap break-words rounded-2xl rounded-br bg-[#E9E6DD] px-3.5 py-2.5">
      {text}
    </div>
  )
}

function ConversationEntry({ entry, onOpenEvidence }: { entry: AuditEntry; onOpenEvidence: (taskId: string) => void }) {
  if (entry.kind === 'auditor') return <AuditorMessage text={entry.text} />
  if (entry.kind === 'turn') return <TurnEntry entry={entry} />
  if (entry.kind === 'tasks') {
    return (
      <ul className="rounded-[14px] border border-[#e8e6df] bg-white">
        {entry.tasks?.map((task) => <TaskRow key={task.id} task={task} onOpenEvidence={onOpenEvidence} />)}
      </ul>
    )
  }
  return (
    <div className="flex items-center gap-2.5 text-[13px] text-slate-600">
      <span className="h-px flex-1 bg-slate-200" />
      {entry.text}
      <span className="h-px flex-1 bg-slate-200" />
    </div>
  )
}

export function AuditWorkspace({ workspaceId, audit: investigation }: { workspaceId: string; audit: Investigation }) {
  const [audit, setAudit] = useState(() => emptyAudit(investigation.status))
  const [draftMessage, setDraftMessage] = useState('')
  const [unreadMessages, setUnreadMessages] = useState<string[]>([])
  const [approvingVersion, setApprovingVersion] = useState(0)
  const [closing, setClosing] = useState(false)
  const [confirmingClose, setConfirmingClose] = useState(false)
  const [periodStart, setPeriodStart] = useState('')
  const [periodEnd, setPeriodEnd] = useState('')
  const [downloading, setDownloading] = useState(false)
  const [showOpenControls, setShowOpenControls] = useState(false)
  const [confirmingCancel, setConfirmingCancel] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [evidenceTaskId, setEvidenceTaskId] = useState<string | null>(null)
  const messageInput = useRef<HTMLTextAreaElement>(null)
  const conversation = useRef<HTMLDivElement>(null)
  const followsEnd = useRef(true)
  const auditId = investigation.id

  useEffect(() => {
    const controller = new AbortController()
    let lastEventId = 0
    setAudit(emptyAudit(investigation.status))

    const followAudit = async () => {
      while (!controller.signal.aborted) {
        try {
          const outcome = await streamInvestigationEvents(
            workspaceId,
            auditId,
            lastEventId,
            (event) => {
              lastEventId = event.id
              setAudit((current) => applyAuditEvent(current, event))
              if (event.type === 'close.refused') setClosing(false)
              if (event.type === 'auditor.input' && event.payload.action === 'message') {
                setUnreadMessages((current) => {
                  const index = current.indexOf(event.payload.text)
                  return index < 0 ? current : current.filter((_, position) => position !== index)
                })
              }
            },
            controller.signal
          )
          if (outcome === 'ended') return
        } catch (error: any) {
          if (controller.signal.aborted) return
          // fetch reports a dropped connection as a TypeError; anything else will not fix itself
          if (!(error instanceof TypeError)) {
            setErrorMessage(error?.message || 'Live updates stopped. Reload the page.')
            return
          }
        }
        await new Promise((resolve) => setTimeout(resolve, RECONNECT_MS))
      }
    }

    followAudit()
    return () => controller.abort()
    // The starting status only seeds the replay; a new status must not restart the stream
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workspaceId, auditId])

  useEffect(() => {
    if (followsEnd.current && conversation.current) {
      conversation.current.scrollTop = conversation.current.scrollHeight
    }
  }, [audit.entries, audit.status, unreadMessages])

  const rememberScrollPosition = () => {
    const element = conversation.current
    if (!element) return
    followsEnd.current = element.scrollHeight - element.scrollTop - element.clientHeight < FOLLOW_DISTANCE_PX
  }

  const sendMessage = async (event?: FormEvent) => {
    event?.preventDefault()
    const text = draftMessage.trim()
    if (!text) return
    setErrorMessage('')
    setDraftMessage('')
    followsEnd.current = true
    setUnreadMessages((current) => [...current, text])
    try {
      await sendAuditMessage(workspaceId, auditId, text)
    } catch (error: any) {
      setUnreadMessages((current) => current.filter((message) => message !== text))
      setDraftMessage(text)
      setErrorMessage(error?.message || 'Could not send your message.')
    }
  }

  const approveVersion = async () => {
    setErrorMessage('')
    setApprovingVersion(audit.controlVersion)
    try {
      await approveControls(workspaceId, auditId, audit.controlVersion)
    } catch (error: any) {
      setApprovingVersion(0)
      setErrorMessage(error?.message || 'Could not approve the controls.')
    }
  }

  const requestClose = () => {
    setErrorMessage('')
    if (openControls(audit).length > 0) {
      setShowOpenControls(true)
      return
    }
    setConfirmingClose(true)
  }

  const confirmClose = async (event: FormEvent) => {
    event.preventDefault()
    setErrorMessage('')
    setConfirmingClose(false)
    setClosing(true)
    try {
      await closeAudit(workspaceId, auditId, periodStart, periodEnd)
    } catch (error: any) {
      setClosing(false)
      setErrorMessage(error?.message || 'Could not close the audit.')
    }
  }

  const downloadControls = async () => {
    setErrorMessage('')
    setDownloading(true)
    try {
      // The PDF renderer is large, so it loads only when someone downloads
      const { downloadControlsPdf } = await import('@/components/sherlock/controls-pdf')
      await downloadControlsPdf(audit, investigation.question, auditId)
    } catch (error) {
      console.error('Controls PDF failed', error)
      setErrorMessage('Could not create the controls PDF. Try again.')
    } finally {
      setDownloading(false)
    }
  }

  const cancelAudit = async () => {
    setConfirmingCancel(false)
    setErrorMessage('')
    try {
      await cancelInvestigation(workspaceId, auditId)
    } catch (error: any) {
      setErrorMessage(error?.message || 'Could not cancel the audit.')
    }
  }

  const isFinished = FINISHED_STATUSES.includes(audit.status)
  const openCount = openControls(audit).length
  const controlCount = audit.controls.length
  const needsApproval = audit.status === 'awaiting_controls' && !audit.isApproved && controlCount > 0
  const evidenceControlId = auditTasks(audit).find((task) => task.id === evidenceTaskId)?.controlId
  const evidenceControl = audit.controls.find((control) => control.id === evidenceControlId)
  const visibleError = errorMessage || audit.errorMessage

  return (
    <div className="flex min-h-full flex-col text-[15px] leading-6 text-slate-900 lg:h-full">
      <header className="flex flex-wrap items-center gap-3 border-b border-[#e8e6df] bg-white px-5 py-4 sm:px-7">
        <div className="min-w-0 flex-1 basis-80">
          <Link href="/dashboard/investigations" className="inline-flex items-center gap-1 text-xs text-slate-600 hover:text-slate-900">
            <ChevronLeft size={13} strokeWidth={1.75} />
            AuditBook
          </Link>
          <h1 className="truncate text-lg font-semibold" title={investigation.question}>
            {investigation.question}
          </h1>
          <p className="flex flex-wrap items-center gap-2 text-[13px] text-slate-600">
            <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${STATUS_STYLES[audit.status] || 'bg-slate-100 text-slate-700'}`}>
              {STATUS_LABELS[audit.status] || audit.status}
            </span>
            {controlCount > 0 && `${controlCount - openCount} of ${controlCount} controls concluded`}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-sm font-medium">
          {!isFinished &&
            (confirmingCancel ? (
              <>
                <button onClick={cancelAudit} className="min-h-11 rounded-full bg-red-700 px-4 text-white hover:bg-red-800">
                  Stop for good
                </button>
                <button onClick={() => setConfirmingCancel(false)} className="min-h-11 rounded-full px-3 hover:bg-slate-100">
                  Keep going
                </button>
              </>
            ) : (
              <button onClick={() => setConfirmingCancel(true)} className="min-h-11 rounded-full px-3 text-slate-600 hover:bg-slate-100">
                Cancel audit
              </button>
            ))}
          <button
            onClick={downloadControls}
            disabled={downloading || controlCount === 0}
            title={controlCount === 0 ? 'There are no controls yet' : undefined}
            className="inline-flex min-h-11 items-center gap-2 rounded-full border border-[#dedbd2] bg-white px-4 hover:border-slate-400 disabled:opacity-50"
          >
            <Download size={16} strokeWidth={1.75} />
            {downloading ? 'Preparing PDF…' : 'Download Controls'}
          </button>
          {!isFinished && (
            <button
              onClick={requestClose}
              disabled={closing || confirmingClose}
              className="min-h-11 rounded-full border border-[#dedbd2] bg-white px-4 hover:border-slate-400 disabled:opacity-50"
            >
              {closing ? 'Closing…' : 'Close audit'}
            </button>
          )}
        </div>
      </header>

      {showOpenControls && openCount > 0 && !isFinished && (
        <p role="alert" className="bg-amber-100 px-5 py-2.5 text-sm text-amber-900 sm:px-7">
          This audit stays open until every control is concluded. {openCount} left.
        </p>
      )}
      {confirmingClose && !isFinished && (
        <form onSubmit={confirmClose} className="flex flex-wrap items-end gap-3 border-b border-[#e8e6df] bg-white px-5 py-4 text-sm sm:px-7">
          <p className="w-full text-slate-600">
            Closing ends the conversation and creates the workpaper. The period audited is optional, and can't be added later.
          </p>
          <label className="font-medium">
            Period start
            <input
              type="date"
              value={periodStart}
              max={periodEnd || undefined}
              required={Boolean(periodEnd)}
              onChange={(event) => setPeriodStart(event.target.value)}
              className="mt-1 block min-h-11 rounded-xl border border-[#dedbd2] bg-white px-3 font-normal"
            />
          </label>
          <label className="font-medium">
            Period end
            <input
              type="date"
              value={periodEnd}
              min={periodStart || undefined}
              required={Boolean(periodStart)}
              onChange={(event) => setPeriodEnd(event.target.value)}
              className="mt-1 block min-h-11 rounded-xl border border-[#dedbd2] bg-white px-3 font-normal"
            />
          </label>
          <button type="submit" className="min-h-11 rounded-full bg-[#0a0b0f] px-4 font-medium text-white hover:bg-slate-800">
            Close audit
          </button>
          <button
            type="button"
            onClick={() => setConfirmingClose(false)}
            className="min-h-11 rounded-full px-3 font-medium hover:bg-slate-100"
          >
            Keep working
          </button>
        </form>
      )}
      {visibleError && (
        <p role="alert" className="flex items-center gap-2 bg-red-50 px-5 py-2.5 text-sm text-red-700 sm:px-7">
          <AlertTriangle size={14} className="flex-shrink-0" /> {visibleError}
        </p>
      )}

      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        <section aria-label="Conversation" className="flex min-h-0 min-w-0 flex-1 flex-col">
          <div ref={conversation} onScroll={rememberScrollPosition} className="min-h-0 flex-1 lg:overflow-y-auto">
            <div className="mx-auto w-full max-w-[752px] space-y-5 px-5 py-7 sm:px-7">
              <AuditorMessage text={investigation.question} />
              {audit.entries.map((entry) => (
                <ConversationEntry key={entry.key} entry={entry} onOpenEvidence={setEvidenceTaskId} />
              ))}

              {needsApproval && (
                <div className="rounded-[14px] border border-slate-900 bg-white p-5">
                  <h2 className="text-base font-semibold">
                    Approve {controlCount} {controlCount === 1 ? 'control' : 'controls'} for testing?
                  </h2>
                  <p className="mb-4 mt-1 text-slate-600">
                    You are approving version {audit.controlVersion}. If it changes later, Sherlock asks you again.
                  </p>
                  <div className="flex flex-wrap gap-2.5 text-sm font-medium">
                    <button
                      onClick={approveVersion}
                      disabled={approvingVersion === audit.controlVersion}
                      className="min-h-11 rounded-full bg-[#0a0b0f] px-4 text-white hover:bg-slate-800 disabled:opacity-50"
                    >
                      {approvingVersion === audit.controlVersion ? 'Approving…' : `Approve version ${audit.controlVersion}`}
                    </button>
                    <button
                      onClick={() => messageInput.current?.focus()}
                      className="min-h-11 rounded-full border border-[#dedbd2] bg-white px-4 hover:border-slate-400"
                    >
                      Ask for changes
                    </button>
                  </div>
                </div>
              )}

              {unreadMessages.map((text, index) => (
                <div key={index} className="space-y-1">
                  <AuditorMessage text={text} />
                  <p className="text-right text-[13px] text-slate-600">Sent. Sherlock reads it before its next step.</p>
                </div>
              ))}

              {audit.status === 'completed' && (
                <>
                  <p className="rounded-[14px] bg-[#0a0b0f] px-5 py-4 text-white">
                    This audit is closed. The conversation and results stay in AuditBook.
                  </p>
                  <WorkpaperCard workspaceId={workspaceId} auditId={auditId} />
                </>
              )}
            </div>
          </div>

          {!isFinished && (
            <form onSubmit={sendMessage} className="sticky bottom-0 mx-auto w-full max-w-[752px] bg-[#f9f9f7] px-5 pb-6 pt-3 sm:px-7">
              <div className="flex items-end gap-2 rounded-[14px] border border-[#dedbd2] bg-white p-1.5 focus-within:border-slate-500">
                <textarea
                  ref={messageInput}
                  aria-label="Message Sherlock"
                  rows={1}
                  maxLength={8000}
                  value={draftMessage}
                  onChange={(event) => setDraftMessage(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing) return
                    event.preventDefault()
                    sendMessage()
                  }}
                  placeholder={needsApproval ? 'Ask a question or describe a change' : 'Message Sherlock'}
                  className="max-h-40 min-h-11 min-w-0 flex-1 resize-none bg-transparent px-3 py-2.5 [field-sizing:content] focus:outline-none"
                />
                <button
                  disabled={!draftMessage.trim()}
                  className="min-h-11 rounded-full bg-[#0a0b0f] px-4 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-40"
                >
                  Send
                </button>
              </div>
            </form>
          )}
        </section>
        <AuditControls audit={audit} onOpenEvidence={setEvidenceTaskId} />
      </div>
      {evidenceTaskId && (
        <EvidencePanel
          key={evidenceTaskId}
          workspaceId={workspaceId}
          auditId={auditId}
          taskId={evidenceTaskId}
          controlObjective={evidenceControl?.objective || ''}
          onClose={() => setEvidenceTaskId(null)}
        />
      )}
    </div>
  )
}
