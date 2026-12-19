'use client'

import { useEffect, useRef, useState } from 'react'
import { ChevronDown, ChevronRight, ChevronUp, Folder, RotateCcw, X } from 'lucide-react'
import { Spinner } from '@/components/spinner'
import {
  createUploadBatch,
  getUploadBatch,
  sendBatchFile,
  skipUploadBatchItems,
  type UploadBatchItem,
} from '@/lib/upload-api'
import type { PickedUpload } from '@/lib/dropped-files'

const PARALLEL_UPLOADS = 3
const STORED_BATCHES_KEY = 'capifort.upload_batches'

type RowStatus =
  | 'waiting'
  | 'sending'
  | 'saving'
  | 'done'
  | 'conflict'
  | 'rejected'
  | 'failed'
  | 'skipped'
  | 'needs_file'
  | 'interrupted'

type ConflictChoice = 'version' | 'rename' | 'skip'

interface UploadRow {
  key: string
  batchId: string
  uploadId: string | null
  name: string
  relativePath: string
  size: number
  status: RowStatus
  loadedBytes: number
  reason: string
  conflictPolicy: 'version' | 'rename'
  nextVersionNumber: number | null
}

interface TrayBatch {
  id: string
  workspaceId: string
  folderId: string
}

export interface UploadRequest extends PickedUpload {
  key: number
  workspaceId: string
  folderId: string
}

const ACTIVE_STATUSES: RowStatus[] = ['sending', 'saving']
const OPEN_STATUSES: RowStatus[] = ['waiting', 'sending', 'saving', 'conflict', 'needs_file', 'interrupted']
const CANCELLABLE_STATUSES: RowStatus[] = ['waiting', 'sending', 'saving', 'conflict', 'needs_file', 'interrupted']
const COLLAPSE_GROUPS_ABOVE = 50

function formatBytes(bytes: number) {
  const units = ['B', 'KB', 'MB', 'GB']
  let value = bytes
  let unit = 0
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024
    unit += 1
  }
  return `${value.toFixed(unit === 0 ? 0 : 1)} ${units[unit]}`
}

function rowFromItem(batchId: string, item: UploadBatchItem, hasFile: boolean): UploadRow {
  const statusByServerStatus: Record<string, RowStatus> = {
    queued: item.conflict ? 'conflict' : hasFile ? 'waiting' : 'needs_file',
    in_progress: 'interrupted',
    completed: 'done',
    failed: 'failed',
    skipped: 'skipped',
    abandoned: 'skipped',
    rejected: 'rejected',
  }
  return {
    key: `${batchId}:${item.client_id}`,
    batchId,
    uploadId: item.upload_id,
    name: item.name,
    relativePath: item.relative_path || item.name,
    size: item.size,
    status: statusByServerStatus[item.status] || 'failed',
    loadedBytes: 0,
    reason: item.status === 'abandoned' ? 'Abandoned after 24 hours' : item.reason || '',
    conflictPolicy: 'version',
    nextVersionNumber: item.conflict?.next_version_number ?? null,
  }
}

function readStoredBatches(): Array<{ workspaceId: string; batchId: string }> {
  try {
    return JSON.parse(sessionStorage.getItem(STORED_BATCHES_KEY) || '[]')
  } catch {
    return []
  }
}

function writeStoredBatches(batches: Array<{ workspaceId: string; batchId: string }>) {
  try {
    sessionStorage.setItem(STORED_BATCHES_KEY, JSON.stringify(batches))
  } catch {
    // Private mode can refuse storage; uploads still work, only reload recovery is lost
  }
}

export function UploadTray({
  request,
  onFileUploaded,
}: {
  request: UploadRequest | null
  onFileUploaded: (folderId: string) => void
}) {
  const [batches, setBatches] = useState<TrayBatch[]>([])
  const [rows, setRows] = useState<UploadRow[]>([])
  const [notice, setNotice] = useState('')
  const [info, setInfo] = useState('')
  const [collapsed, setCollapsed] = useState(false)
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({})

  // File objects and XHR handles are not state: they never render and must not be copied on every update
  const filesRef = useRef(new Map<string, File>())
  const abortsRef = useRef(new Map<string, () => void>())
  const sendingKeysRef = useRef(new Set<string>())
  const restoreStartedRef = useRef(false)
  const restoredRef = useRef(false)

  const updateRows = (keys: string[], changes: Partial<UploadRow>) => {
    setRows((previous) => previous.map((row) => (keys.includes(row.key) ? { ...row, ...changes } : row)))
  }

  const findBatch = (batchId: string) => batches.find((batch) => batch.id === batchId)

  useEffect(() => {
    if (restoreStartedRef.current) return
    restoreStartedRef.current = true
    const storedBatches = readStoredBatches()
    Promise.all(
      storedBatches.map((stored) =>
        getUploadBatch(stored.workspaceId, stored.batchId)
          .then((batch) => ({ stored, batch }))
          .catch(() => null)
      )
    ).then((results) => {
      const found = results.filter((result) => result !== null)
      setBatches((previous) => [
        ...found.map(({ stored, batch }) => ({ id: batch.id, workspaceId: stored.workspaceId, folderId: batch.folder_id })),
        ...previous,
      ])
      setRows((previous) => [
        ...found.flatMap(({ batch }) => batch.items.map((item) => rowFromItem(batch.id, item, false))),
        ...previous,
      ])
      restoredRef.current = true
    })
  }, [])

  useEffect(() => {
    if (request) startBatch(request)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [request?.key])

  useEffect(() => {
    if (!restoredRef.current) return
    const openBatches = batches.filter((batch) =>
      rows.some((row) => row.batchId === batch.id && (OPEN_STATUSES.includes(row.status) || row.status === 'failed'))
    )
    writeStoredBatches(openBatches.map((batch) => ({ workspaceId: batch.workspaceId, batchId: batch.id })))
  }, [batches, rows])

  useEffect(() => {
    const freeSlots = PARALLEL_UPLOADS - sendingKeysRef.current.size
    if (freeSlots <= 0) return
    rows
      .filter((row) => row.status === 'waiting' && !sendingKeysRef.current.has(row.key))
      .slice(0, freeSlots)
      .forEach(sendRow)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows])

  const hasUnsentWork = rows.some((row) => row.status === 'waiting' || ACTIVE_STATUSES.includes(row.status))
  useEffect(() => {
    if (!hasUnsentWork) return
    const warnBeforeLeaving = (event: BeforeUnloadEvent) => {
      event.preventDefault()
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', warnBeforeLeaving)
    return () => window.removeEventListener('beforeunload', warnBeforeLeaving)
  }, [hasUnsentWork])

  const startBatch = async (uploadRequest: UploadRequest) => {
    setNotice('')
    setCollapsed(false)
    const skippedCount = uploadRequest.skippedCount
    setInfo(skippedCount ? `${skippedCount} system file${skippedCount === 1 ? '' : 's'} skipped` : '')
    if (uploadRequest.files.length === 0 && uploadRequest.emptyFolders.length === 0) {
      setInfo('Nothing to upload: the selection only had system files.')
      return
    }

    const clientFiles = uploadRequest.files.map((picked, index) => ({
      clientId: `${uploadRequest.key}-${index}`,
      ...picked,
    }))
    try {
      const batch = await createUploadBatch(
        uploadRequest.workspaceId,
        uploadRequest.folderId,
        clientFiles.map(({ clientId, file, relativePath }) => ({
          client_id: clientId,
          name: file.name,
          size: file.size,
          mime_type: file.type || null,
          relative_path: relativePath.includes('/') ? relativePath : null,
        })),
        uploadRequest.emptyFolders
      )
      clientFiles.forEach(({ clientId, file }) => filesRef.current.set(`${batch.id}:${clientId}`, file))
      setBatches((previous) => [
        ...previous,
        { id: batch.id, workspaceId: uploadRequest.workspaceId, folderId: batch.folder_id },
      ])
      setRows((previous) => [...previous, ...batch.items.map((item) => rowFromItem(batch.id, item, true))])
      onFileUploaded(batch.folder_id)
    } catch (err: any) {
      setNotice(err.message || 'Could not start the upload.')
    }
  }

  const sendRow = (row: UploadRow) => {
    const batch = findBatch(row.batchId)
    const file = filesRef.current.get(row.key)
    if (!batch || !file || !row.uploadId) {
      updateRows([row.key], { status: 'needs_file' })
      return
    }

    sendingKeysRef.current.add(row.key)
    updateRows([row.key], { status: 'sending', loadedBytes: 0, reason: '' })
    let lastPercent = -1
    const { done, abort } = sendBatchFile({
      workspaceId: batch.workspaceId,
      batchId: batch.id,
      uploadId: row.uploadId,
      folderId: batch.folderId,
      file,
      conflictPolicy: row.conflictPolicy,
      onProgress: (loadedBytes) => {
        // Re-render once per percent, not on every progress event, so 1,000 rows stay smooth
        const percent = Math.floor((loadedBytes * 100) / (row.size || 1))
        if (percent === lastPercent) return
        lastPercent = percent
        updateRows([row.key], { loadedBytes })
      },
      onBytesSent: () => updateRows([row.key], { status: 'saving' }),
    })
    abortsRef.current.set(row.key, abort)

    done
      .then(() => {
        updateRows([row.key], { status: 'done', loadedBytes: row.size })
        onFileUploaded(batch.folderId)
      })
      .catch((err: any) => {
        if (err.name === 'AbortError') return
        updateRows([row.key], { status: 'failed', reason: err.message || 'Upload failed' })
      })
      .finally(() => {
        sendingKeysRef.current.delete(row.key)
        abortsRef.current.delete(row.key)
        setRows((previous) => [...previous])
      })
  }

  const skipOnServer = (rowsToSkip: UploadRow[]) => {
    const uploadIdsByBatch = new Map<string, string[]>()
    rowsToSkip.forEach((row) => {
      if (!row.uploadId) return
      uploadIdsByBatch.set(row.batchId, [...(uploadIdsByBatch.get(row.batchId) || []), row.uploadId])
    })
    uploadIdsByBatch.forEach((uploadIds, batchId) => {
      const batch = findBatch(batchId)
      if (!batch) return
      skipUploadBatchItems(batch.workspaceId, batchId, uploadIds).catch((err: any) =>
        setNotice(err.message || 'Could not skip some files.')
      )
    })
  }

  const cancelRows = (rowsToCancel: UploadRow[]) => {
    const idleRows = rowsToCancel.filter((row) => !ACTIVE_STATUSES.includes(row.status) && row.status !== 'interrupted')
    const activeRows = rowsToCancel.filter((row) => ACTIVE_STATUSES.includes(row.status) || row.status === 'interrupted')
    updateRows(rowsToCancel.map((row) => row.key), { status: 'skipped', reason: 'Cancelled' })
    skipOnServer(idleRows)
    if (activeRows.length === 0) return

    activeRows.forEach((row) => abortsRef.current.get(row.key)?.())
    // The server only lets a row be skipped once it has seen the aborted request fail
    window.setTimeout(() => {
      activeRows.forEach((row) => {
        const batch = findBatch(row.batchId)
        if (batch && row.uploadId) skipUploadBatchItems(batch.workspaceId, row.batchId, [row.uploadId]).catch(() => {})
      })
    }, 2000)
  }

  const chooseConflict = (rowsToResolve: UploadRow[], choice: ConflictChoice) => {
    if (choice === 'skip') {
      updateRows(rowsToResolve.map((row) => row.key), { status: 'skipped', reason: 'Skipped' })
      skipOnServer(rowsToResolve)
      return
    }
    updateRows(rowsToResolve.map((row) => row.key), { status: 'waiting', conflictPolicy: choice })
  }

  const retryRows = (rowsToRetry: UploadRow[]) => {
    const withFile = rowsToRetry.filter((row) => filesRef.current.has(row.key))
    const withoutFile = rowsToRetry.filter((row) => !filesRef.current.has(row.key))
    updateRows(withFile.map((row) => row.key), { status: 'waiting', reason: '' })
    updateRows(withoutFile.map((row) => row.key), { status: 'needs_file' })
  }

  const reattachFiles = (pickedFiles: File[]) => {
    const waitingForFile = rows.filter(
      (row) => row.status === 'needs_file' || (row.status === 'failed' && !filesRef.current.has(row.key))
    )
    const matchedKeys: string[] = []
    let unmatched = 0
    pickedFiles.forEach((file) => {
      const pickedPath = file.webkitRelativePath || file.name
      const isFree = (row: UploadRow) => row.size === file.size && !matchedKeys.includes(row.key)
      const match =
        waitingForFile.find((row) => isFree(row) && row.relativePath === pickedPath) ||
        waitingForFile.find((row) => isFree(row) && row.name === file.name)
      if (!match) {
        unmatched += 1
        return
      }
      filesRef.current.set(match.key, file)
      matchedKeys.push(match.key)
    })
    updateRows(matchedKeys, { status: 'waiting', reason: '' })
    setNotice(unmatched ? `${unmatched} selected file${unmatched === 1 ? '' : 's'} did not match a waiting upload.` : '')
  }

  const clearTray = () => {
    setRows([])
    setBatches([])
    setNotice('')
    setInfo('')
    setOpenGroups({})
    filesRef.current.clear()
    writeStoredBatches([])
  }

  if (rows.length === 0 && !notice && !info) return null

  const countedRows = rows.filter((row) => row.status !== 'rejected')
  const doneCount = rows.filter((row) => row.status === 'done').length
  const failedRows = rows.filter((row) => row.status === 'failed')
  const conflictRows = rows.filter((row) => row.status === 'conflict')
  const needsFileCount = rows.filter(
    (row) => row.status === 'needs_file' || (row.status === 'failed' && !filesRef.current.has(row.key))
  ).length
  const cancellableRows = rows.filter((row) => CANCELLABLE_STATUSES.includes(row.status))
  const isWorking = rows.some((row) => row.status === 'waiting' || ACTIVE_STATUSES.includes(row.status))
  const totalBytes = countedRows.filter((row) => row.status !== 'skipped').reduce((sum, row) => sum + row.size, 0)
  const sentBytes = countedRows.reduce(
    (sum, row) => sum + (row.status === 'done' ? row.size : ACTIVE_STATUSES.includes(row.status) ? row.loadedBytes : 0),
    0
  )

  const title = isWorking
    ? `Uploading ${countedRows.length} file${countedRows.length === 1 ? '' : 's'}`
    : conflictRows.length
      ? 'Waiting for your choice'
      : failedRows.length
        ? 'Finished with errors'
        : 'Upload complete'

  return (
    <section
      aria-label="Uploads"
      className="fixed bottom-4 right-4 z-40 w-[min(400px,calc(100vw-2rem))] overflow-hidden rounded-[14px] border border-[#e2e0d8] bg-white shadow-[0_18px_40px_-16px_rgba(15,23,42,0.35)]"
    >
      <header className="flex items-center gap-2 border-b border-[#eceae4] px-4 py-3">
        {isWorking && <Spinner size={14} className="text-slate-500" />}
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-slate-900">{title}</p>
          <p className="text-xs text-slate-500">
            {doneCount} of {countedRows.length} uploaded
            {failedRows.length > 0 && ` · ${failedRows.length} failed`}
          </p>
        </div>
        <button
          onClick={() => setCollapsed(!collapsed)}
          aria-label={collapsed ? 'Expand uploads' : 'Collapse uploads'}
          className="rounded-full p-1.5 text-slate-500 hover:bg-slate-100"
        >
          {collapsed ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
        </button>
        {!isWorking && (
          <button onClick={clearTray} aria-label="Close uploads" className="rounded-full p-1.5 text-slate-500 hover:bg-slate-100">
            <X size={16} />
          </button>
        )}
      </header>

      <div className="h-1 bg-slate-100">
        <div
          className="h-full bg-slate-900 transition-[width] duration-300"
          style={{ width: `${totalBytes ? Math.min(100, (sentBytes * 100) / totalBytes) : 0}%` }}
        />
      </div>

      {!collapsed && (
        <>
          {notice && (
            <p role="alert" className="border-b border-red-100 bg-red-50 px-4 py-2 text-xs text-red-700">
              {notice}
            </p>
          )}

          {info && <p className="border-b border-[#eceae4] px-4 py-2 text-xs text-slate-500">{info}</p>}

          {conflictRows.length > 1 && (
            <div className="flex flex-wrap items-center gap-1.5 border-b border-[#eceae4] bg-amber-50 px-4 py-2 text-xs text-amber-900">
              <span className="mr-1">{conflictRows.length} files already exist here</span>
              <ConflictButtons onChoose={(choice) => chooseConflict(conflictRows, choice)} suffix=" for all" />
            </div>
          )}

          {(failedRows.length > 0 || needsFileCount > 0 || cancellableRows.length > 0) && (
            <div className="flex flex-wrap items-center gap-3 border-b border-[#eceae4] px-4 py-2 text-xs">
              {failedRows.some((row) => filesRef.current.has(row.key)) && (
                <button onClick={() => retryRows(failedRows)} className="font-medium text-slate-900 underline">
                  Retry all failed
                </button>
              )}
              {needsFileCount > 0 && (
                <label className="cursor-pointer font-medium text-slate-900 underline focus-within:ring-2 focus-within:ring-slate-400">
                  Re-select {needsFileCount} file{needsFileCount === 1 ? '' : 's'} to resume
                  <input
                    type="file"
                    multiple
                    className="sr-only"
                    onChange={(e) => {
                      reattachFiles(Array.from(e.target.files || []))
                      e.target.value = ''
                    }}
                  />
                </label>
              )}
              {cancellableRows.length > 0 && (
                <button onClick={() => cancelRows(cancellableRows)} className="ml-auto text-slate-500 hover:text-slate-900">
                  Cancel remaining
                </button>
              )}
            </div>
          )}

          <ul className="max-h-[320px] overflow-y-auto">
            {groupRowsByFolder(rows).map((group) => {
              const isOpen = !group.folderName || (openGroups[group.key] ?? group.rows.length <= COLLAPSE_GROUPS_ABOVE)
              const visibleRows = isOpen
                ? group.rows
                : group.rows.filter((row) => row.status === 'failed' || row.status === 'conflict')
              return (
                <li key={group.key}>
                  {group.folderName && (
                    <FolderGroupHeader
                      folderName={group.folderName}
                      groupRows={group.rows}
                      isOpen={isOpen}
                      onToggle={() => setOpenGroups((previous) => ({ ...previous, [group.key]: !isOpen }))}
                    />
                  )}
                  <ul>
                    {visibleRows.map((row) => (
                      <UploadRowItem
                        key={row.key}
                        row={row}
                        folderPath={group.folderName ? row.relativePath.split('/').slice(1, -1).join('/') : ''}
                        hasFile={filesRef.current.has(row.key)}
                        onCancel={() => cancelRows([row])}
                        onRetry={() => retryRows([row])}
                        onChoose={(choice) => chooseConflict([row], choice)}
                      />
                    ))}
                  </ul>
                </li>
              )
            })}
          </ul>
        </>
      )}
    </section>
  )
}

function ConflictButtons({ onChoose, suffix = '' }: { onChoose: (choice: ConflictChoice) => void; suffix?: string }) {
  const choices: Array<{ choice: ConflictChoice; label: string }> = [
    { choice: 'version', label: 'New version' },
    { choice: 'rename', label: 'Keep both' },
    { choice: 'skip', label: 'Skip' },
  ]
  return (
    <>
      {choices.map(({ choice, label }) => (
        <button
          key={choice}
          onClick={() => onChoose(choice)}
          className="rounded-full border border-[#dedbd2] bg-white px-2.5 py-1 font-medium text-slate-900 hover:border-slate-400"
        >
          {label}
          {suffix}
        </button>
      ))}
    </>
  )
}

function groupRowsByFolder(rows: UploadRow[]) {
  const groups: Array<{ key: string; folderName: string; rows: UploadRow[] }> = []
  rows.forEach((row) => {
    const folderName = row.relativePath.includes('/') ? row.relativePath.split('/')[0] : ''
    const key = `${row.batchId}:${folderName}`
    const group = groups.find((existing) => existing.key === key)
    if (group) group.rows.push(row)
    else groups.push({ key, folderName, rows: [row] })
  })
  return groups
}

function FolderGroupHeader({
  folderName,
  groupRows,
  isOpen,
  onToggle,
}: {
  folderName: string
  groupRows: UploadRow[]
  isOpen: boolean
  onToggle: () => void
}) {
  const countedRows = groupRows.filter((row) => row.status !== 'rejected')
  const doneCount = countedRows.filter((row) => row.status === 'done').length
  const failedCount = countedRows.filter((row) => row.status === 'failed').length
  return (
    <button
      onClick={onToggle}
      aria-expanded={isOpen}
      className="flex w-full items-center gap-2 border-b border-[#f1efe9] bg-[#faf9f6] px-4 py-2 text-left hover:bg-[#f4f2ec]"
    >
      {isOpen ? <ChevronDown size={14} className="text-slate-500" /> : <ChevronRight size={14} className="text-slate-500" />}
      <Folder size={14} className="text-slate-500" />
      <span className="min-w-0 flex-1 truncate text-[13px] font-medium text-slate-900">{folderName}</span>
      <span className="text-xs text-slate-500">
        {doneCount} of {countedRows.length}
        {failedCount > 0 && ` · ${failedCount} failed`}
      </span>
    </button>
  )
}

function UploadRowItem({
  row,
  folderPath,
  hasFile,
  onCancel,
  onRetry,
  onChoose,
}: {
  row: UploadRow
  folderPath: string
  hasFile: boolean
  onCancel: () => void
  onRetry: () => void
  onChoose: (choice: ConflictChoice) => void
}) {
  const statusText: Record<RowStatus, string> = {
    waiting: 'Waiting',
    sending: `${formatBytes(row.loadedBytes)} of ${formatBytes(row.size)}`,
    saving: 'Processing',
    done: row.conflictPolicy === 'version' && row.nextVersionNumber ? `Uploaded · v${row.nextVersionNumber}` : 'Uploaded',
    conflict: 'Already in this folder',
    rejected: row.reason,
    failed: row.reason || 'Upload failed',
    skipped: row.reason || 'Skipped',
    needs_file: 'Re-select to resume',
    interrupted: 'Interrupted by a page reload',
  }
  const statusColor: Partial<Record<RowStatus, string>> = {
    done: 'text-emerald-700',
    conflict: 'text-amber-700',
    rejected: 'text-red-700',
    failed: 'text-red-700',
  }

  return (
    <li className="border-b border-[#f1efe9] px-4 py-2.5 last:border-b-0">
      <div className="flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13px] font-medium text-slate-900">
            {folderPath && <span className="font-normal text-slate-400">{folderPath}/</span>}
            {row.name}
          </p>
          <p className={`truncate text-xs ${statusColor[row.status] || 'text-slate-500'}`}>
            {statusText[row.status]}
            {row.status === 'failed' && !hasFile && ' · re-select to retry'}
          </p>
        </div>
        {row.status === 'failed' && hasFile && (
          <button onClick={onRetry} aria-label={`Retry ${row.name}`} className="rounded-full p-1.5 text-slate-500 hover:bg-slate-100">
            <RotateCcw size={14} />
          </button>
        )}
        {CANCELLABLE_STATUSES.includes(row.status) && (
          <button onClick={onCancel} aria-label={`Cancel ${row.name}`} className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100">
            <X size={14} />
          </button>
        )}
      </div>
      {ACTIVE_STATUSES.includes(row.status) && (
        <div className="mt-1.5 h-1 rounded-full bg-slate-100">
          <div
            className="h-full rounded-full bg-slate-900 transition-[width] duration-300"
            style={{ width: `${row.size ? Math.min(100, (row.loadedBytes * 100) / row.size) : 100}%` }}
          />
        </div>
      )}
      {row.status === 'conflict' && (
        <div className="mt-2 flex flex-wrap gap-1.5 text-xs">
          <ConflictButtons onChoose={onChoose} />
        </div>
      )}
    </li>
  )
}
