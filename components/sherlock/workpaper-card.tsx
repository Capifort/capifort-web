'use client'

import { type FormEvent, useEffect, useState } from 'react'
import { Download } from 'lucide-react'
import { Spinner } from '@/components/spinner'
import {
  createWorkpaper,
  getWorkpaperDownload,
  listWorkpapers,
  retryWorkpaper,
  signWorkpaper,
  type Workpaper,
} from '@/lib/sherlock-api'

const POLL_MS = 3000
const KIND_LABELS = { draft: 'Draft', signed: 'Signed', correction: 'Correction, not signed' }
const DARK_BUTTON = 'min-h-11 rounded-full bg-[#0a0b0f] px-4 text-white hover:bg-slate-800 disabled:opacity-50'
const LIGHT_BUTTON =
  'inline-flex min-h-11 items-center gap-2 rounded-full border border-[#dedbd2] bg-white px-4 hover:border-slate-400 disabled:opacity-50'

const isBuilding = (workpaper: Workpaper) => workpaper.status === 'queued' || workpaper.status === 'building'

const dateText = (date: string) =>
  new Date(date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })

function describe(workpaper: Workpaper) {
  if (isBuilding(workpaper)) return 'Being prepared'
  if (workpaper.status === 'failed') return 'Could not be prepared'
  if (workpaper.reviewed_by && workpaper.reviewed_at) {
    return `Signed by ${workpaper.reviewed_by.name}, ${dateText(workpaper.reviewed_at)}`
  }
  return `${KIND_LABELS[workpaper.kind]}, ${dateText(workpaper.created_at)}`
}

export function WorkpaperCard({ workspaceId, auditId }: { workspaceId: string; auditId: string }) {
  const [workpapers, setWorkpapers] = useState<Workpaper[] | null>(null)
  const [refreshCount, setRefreshCount] = useState(0)
  const [openForm, setOpenForm] = useState<'sign' | 'correct' | null>(null)
  const [formText, setFormText] = useState('')
  const [busy, setBusy] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')

  // The audit's event stream has ended, so a version being built is polled
  useEffect(() => {
    let isCurrent = true
    let timer: ReturnType<typeof setTimeout> | undefined

    const load = async () => {
      try {
        const loaded = await listWorkpapers(workspaceId, auditId)
        if (!isCurrent) return
        setWorkpapers(loaded)
        if (loaded.some(isBuilding)) timer = setTimeout(load, POLL_MS)
      } catch (error: any) {
        if (isCurrent) setErrorMessage(error?.message || 'Could not load the workpaper.')
      }
    }

    load()
    return () => {
      isCurrent = false
      clearTimeout(timer)
    }
  }, [workspaceId, auditId, refreshCount])

  const run = async (action: () => Promise<void>, failureMessage: string) => {
    setErrorMessage('')
    setBusy(true)
    try {
      await action()
      setOpenForm(null)
      setFormText('')
      setRefreshCount((count) => count + 1)
    } catch (error: any) {
      setErrorMessage(error?.message || failureMessage)
    } finally {
      setBusy(false)
    }
  }

  const download = async (version: number) => {
    setErrorMessage('')
    try {
      const { url } = await getWorkpaperDownload(workspaceId, auditId, version)
      window.location.assign(url)
    } catch (error: any) {
      setErrorMessage(error?.message || 'Could not download the workpaper.')
    }
  }

  const latest = workpapers?.[0]
  const olderVersions = (workpapers || []).slice(1)

  const submitForm = (event: FormEvent) => {
    event.preventDefault()
    if (!latest) return
    const text = formText.trim()
    if (openForm === 'sign') {
      run(() => signWorkpaper(workspaceId, auditId, latest.version, text), 'Could not sign the workpaper.')
    } else {
      run(() => createWorkpaper(workspaceId, auditId, text), 'Could not add the correction.')
    }
  }

  return (
    <section aria-label="Workpaper" className="space-y-4 rounded-[14px] border border-[#e8e6df] bg-white p-5">
      <div>
        <h2 className="text-base font-semibold">Workpaper</h2>
        {!workpapers && !errorMessage && (
          <p className="mt-1 flex items-center gap-2 text-slate-600">
            <Spinner size={14} /> Loading…
          </p>
        )}
        {workpapers && !latest && <p className="mt-1 text-slate-600">This audit has no workpaper yet.</p>}
        {latest && (
          <p className="mt-1 flex items-center gap-2 text-slate-600" aria-live="polite">
            {isBuilding(latest) && <Spinner size={14} />}
            Version {latest.version}. {describe(latest)}
          </p>
        )}
      </div>

      {latest?.status === 'failed' && (
        <div role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
          <p>{latest.error_message}</p>
          {latest.problems.length > 0 && (
            <ul className="mt-1 list-disc pl-5">
              {latest.problems.map((problem) => <li key={problem} className="break-words">{problem}</li>)}
            </ul>
          )}
        </div>
      )}
      {errorMessage && <p role="alert" className="text-sm text-red-700">{errorMessage}</p>}

      {latest?.status === 'ready' && latest.kind !== 'signed' && !latest.can_sign && (
        <p className="text-sm text-slate-600">Someone else must review and sign this version.</p>
      )}

      {!openForm && workpapers && (
        <div className="flex flex-wrap gap-2.5 text-sm font-medium">
          {!latest && (
            <button
              disabled={busy}
              onClick={() => run(() => createWorkpaper(workspaceId, auditId, null), 'Could not create the workpaper.')}
              className={DARK_BUTTON}
            >
              Create workpaper
            </button>
          )}
          {latest?.status === 'failed' && (
            <button
              disabled={busy}
              onClick={() => run(() => retryWorkpaper(workspaceId, auditId, latest.version), 'Could not try again.')}
              className={DARK_BUTTON}
            >
              Try again
            </button>
          )}
          {latest?.status === 'ready' && (
            <button onClick={() => download(latest.version)} className={LIGHT_BUTTON}>
              <Download size={16} strokeWidth={1.75} /> Download
            </button>
          )}
          {latest?.can_sign && (
            <button onClick={() => setOpenForm('sign')} className={DARK_BUTTON}>
              Review and sign
            </button>
          )}
          {latest?.status === 'ready' && latest.kind === 'signed' && (
            <button onClick={() => setOpenForm('correct')} className={LIGHT_BUTTON}>
              Add a correction
            </button>
          )}
        </div>
      )}

      {openForm && latest && (
        <form onSubmit={submitForm} className="space-y-3 text-sm">
          <p className="text-slate-600">
            {openForm === 'sign'
              ? `By signing, you confirm you have reviewed version ${latest.version}. Your name and today's date go on the signed copy.`
              : 'A correction adds a note to a new version, which someone else must sign. It does not change any conclusion.'}
          </p>
          <label className="block font-medium">
            {openForm === 'sign' ? 'Review note (optional)' : 'What is being corrected, and why'}
            <textarea
              rows={3}
              minLength={openForm === 'correct' ? 3 : undefined}
              maxLength={2000}
              required={openForm === 'correct'}
              value={formText}
              onChange={(event) => setFormText(event.target.value)}
              className="mt-1 block w-full rounded-xl border border-[#dedbd2] bg-white px-3 py-2 font-normal focus:border-slate-500 focus:outline-none"
            />
          </label>
          <div className="flex flex-wrap gap-2.5 font-medium">
            <button type="submit" disabled={busy} className={DARK_BUTTON}>
              {busy ? 'Saving…' : openForm === 'sign' ? `Sign version ${latest.version}` : 'Add correction'}
            </button>
            <button
              type="button"
              onClick={() => {
                setOpenForm(null)
                setFormText('')
              }}
              className="min-h-11 rounded-full px-3 hover:bg-slate-100"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {olderVersions.length > 0 && (
        <details className="text-sm">
          <summary className="cursor-pointer text-slate-600">Earlier versions</summary>
          <ul className="mt-2">
            {olderVersions.map((workpaper) => (
              <li key={workpaper.version} className="flex flex-wrap items-center justify-between gap-2 border-t border-[#eceae4] py-2">
                <span className="min-w-0 break-words text-slate-600">
                  Version {workpaper.version}. {describe(workpaper)}
                  {workpaper.reason && `. ${workpaper.reason}`}
                </span>
                {workpaper.status === 'ready' && (
                  <button onClick={() => download(workpaper.version)} className="min-h-11 font-medium text-sky-700 hover:underline">
                    Download
                  </button>
                )}
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  )
}
