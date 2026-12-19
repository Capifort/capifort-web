'use client'

import { useEffect, useRef, useState } from 'react'
import { ChevronRight, Folder as FolderIcon, X } from 'lucide-react'
import { useAuth } from '@/context/auth-context'
import {
  getRootFolder,
  getFolderContents,
  createFolder,
  type FileItem,
  type Folder,
  type FolderContents,
} from '@/lib/file-api'
import { Spinner } from '@/components/spinner'
import { DocumentViewer } from '@/components/document-viewer'
import { UploadTray, type UploadRequest } from '@/components/upload-tray'
import { readDroppedFiles, readPickedFiles, type PickedUpload } from '@/lib/dropped-files'

function formatBytes(bytes: number | null) {
  if (!bytes) return '—'
  const units = ['B', 'KB', 'MB', 'GB']
  let value = bytes
  let unit = 0
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024
    unit += 1
  }
  return `${value.toFixed(unit === 0 ? 0 : 1)} ${units[unit]}`
}

const FILE_TYPE_STYLES: Record<string, string> = {
  pdf: 'bg-red-100 text-red-700',
  doc: 'bg-blue-100 text-blue-700',
  docx: 'bg-blue-100 text-blue-700',
  xls: 'bg-emerald-100 text-emerald-700',
  xlsx: 'bg-emerald-100 text-emerald-700',
  csv: 'bg-emerald-100 text-emerald-700',
  ppt: 'bg-orange-100 text-orange-700',
  pptx: 'bg-orange-100 text-orange-700',
  png: 'bg-purple-100 text-purple-700',
  jpg: 'bg-purple-100 text-purple-700',
  jpeg: 'bg-purple-100 text-purple-700',
  gif: 'bg-purple-100 text-purple-700',
  svg: 'bg-purple-100 text-purple-700',
  webp: 'bg-purple-100 text-purple-700',
  zip: 'bg-slate-200 text-slate-700',
  rar: 'bg-slate-200 text-slate-700',
  '7z': 'bg-slate-200 text-slate-700',
  mp4: 'bg-pink-100 text-pink-700',
  mov: 'bg-pink-100 text-pink-700',
  mp3: 'bg-amber-100 text-amber-700',
  wav: 'bg-amber-100 text-amber-700',
  txt: 'bg-slate-100 text-slate-600',
  md: 'bg-slate-100 text-slate-600',
}

function FileTypeBadge({ extension }: { extension: string | null }) {
  const ext = (extension || '').toLowerCase()
  const className = FILE_TYPE_STYLES[ext] || 'bg-slate-100 text-slate-500'
  const label = ext ? ext.slice(0, 4).toUpperCase() : 'FILE'
  return (
    <span className={`flex h-[42px] w-[42px] flex-shrink-0 items-center justify-center rounded-[11px] text-[10px] font-semibold tracking-wide ${className}`}>
      {label}
    </span>
  )
}

function statusPill(status: string) {
  if (status === 'failed') return 'bg-red-50 text-red-700'
  if (status === 'pending' || status === 'uploading' || status === 'processing') return 'bg-sky-50 text-sky-700'
  return 'bg-emerald-50 text-emerald-700'
}

function NewFolderModal({ onClose, onCreate }: { onClose: () => void; onCreate: (name: string) => Promise<void> }) {
  const [name, setName] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      await onCreate(name)
      onClose()
    } catch (err: any) {
      setError(err.message || 'Failed to create folder.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 px-4">
      <div className="w-full max-w-sm rounded-xl bg-white p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-900">New Folder</h2>
          <button onClick={onClose} aria-label="Close" className="text-slate-400 hover:text-slate-600">
            <X size={16} />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && <p className="text-sm text-red-600">{error}</p>}
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">Folder name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              autoFocus
              placeholder="e.g. Contracts"
              className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm focus:border-slate-400 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 py-2.5 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
          >
            {submitting && <Spinner size={16} />}
            {submitting ? 'Creating…' : 'Create Folder'}
          </button>
        </form>
      </div>
    </div>
  )
}

export default function FilesPage() {
  const { user } = useAuth()
  const workspaceId = user?.current_workspace_id || null

  const [breadcrumb, setBreadcrumb] = useState<Array<{ id: string; name: string }>>([])
  const [contents, setContents] = useState<FolderContents | null>(null)
  const [status, setStatus] = useState<'loading' | 'error' | 'success'>('loading')
  const [newFolderOpen, setNewFolderOpen] = useState(false)
  const [uploadRequest, setUploadRequest] = useState<UploadRequest | null>(null)
  const [dragging, setDragging] = useState(false)
  const [dropError, setDropError] = useState('')
  const [viewingFile, setViewingFile] = useState<FileItem | null>(null)
  const currentFolderRef = useRef<string | undefined>(undefined)
  const refreshTimerRef = useRef<number | undefined>(undefined)

  const loadContents = (folderId: string) => {
    if (!workspaceId) return
    setStatus('loading')
    getFolderContents(workspaceId, folderId)
      .then((data) => {
        setContents(data)
        setStatus('success')
      })
      .catch(() => setStatus('error'))
  }

  useEffect(() => {
    if (!workspaceId) {
      setStatus('error')
      return
    }
    getRootFolder(workspaceId)
      .then((root) => {
        setBreadcrumb([{ id: root.id, name: root.name }])
        loadContents(root.id)
      })
      .catch(() => setStatus('error'))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workspaceId])

  const openFolder = (folder: Folder) => {
    setBreadcrumb((prev) => [...prev, { id: folder.id, name: folder.name }])
    loadContents(folder.id)
  }

  const jumpToBreadcrumb = (index: number) => {
    const next = breadcrumb.slice(0, index + 1)
    setBreadcrumb(next)
    loadContents(next[next.length - 1].id)
  }

  const currentFolderId = breadcrumb[breadcrumb.length - 1]?.id
  currentFolderRef.current = currentFolderId

  const handleCreateFolder = async (name: string) => {
    if (!workspaceId || !currentFolderId) return
    await createFolder(workspaceId, name, currentFolderId)
    loadContents(currentFolderId)
  }

  const uploadFiles = (picked: PickedUpload) => {
    const pickedCount = picked.files.length + picked.emptyFolders.length + picked.skippedCount
    if (pickedCount === 0 || !workspaceId || !currentFolderId) return
    setUploadRequest((previous) => ({
      key: (previous?.key || 0) + 1,
      workspaceId,
      folderId: currentFolderId,
      ...picked,
    }))
  }

  // A batch finishes files every few hundred ms; reload the list at most once per second, without the loading state
  const refreshAfterUpload = (folderId: string) => {
    if (!workspaceId || folderId !== currentFolderRef.current) return
    window.clearTimeout(refreshTimerRef.current)
    refreshTimerRef.current = window.setTimeout(() => {
      if (folderId !== currentFolderRef.current) return
      getFolderContents(workspaceId, folderId)
        .then(setContents)
        .catch(() => {})
    }, 1000)
  }

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const picked = readPickedFiles(e.target.files || [])
    e.target.value = ''
    uploadFiles(picked)
  }

  // Without preventDefault the browser opens a dropped file instead of handing it to us
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    setDragging(true)
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setDropError('')
    setDragging(false)
    readDroppedFiles(e.dataTransfer)
      .then(uploadFiles)
      .catch(() => setDropError('Could not read the dropped folder. Try the Upload folder button instead.'))
  }

  if (!workspaceId) {
    return (
      <div className="min-h-full">
        <header className="border-b border-[#eceae4] bg-white px-5 pb-6 pt-7 sm:px-10">
          <h1 className="text-2xl font-semibold tracking-[-0.022em] text-slate-900">Documents</h1>
          <p className="mt-1.5 text-sm text-slate-500">Manage folders and files in your workspace.</p>
        </header>
        <p className="px-5 py-7 text-sm text-slate-500 sm:px-10">
          No workspace selected yet. Create or switch to one from Settings → Workspace.
        </p>
      </div>
    )
  }

  return (
    <div className="min-h-full">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[#eceae4] bg-white px-5 pb-6 pt-7 sm:px-10">
        <div>
          <h1 className="text-2xl font-semibold tracking-[-0.022em] text-slate-900">Documents</h1>
          <p className="mt-1.5 text-sm text-slate-500">Manage folders and files in your workspace.</p>
        </div>
        <div className="flex gap-2.5">
          <button
            onClick={() => setNewFolderOpen(true)}
            className="h-11 rounded-full border border-[#dedbd2] bg-white px-5 text-sm font-medium text-slate-900 hover:border-slate-300"
          >
            New folder
          </button>
          <label className="flex h-11 cursor-pointer items-center rounded-full border border-[#dedbd2] bg-white px-5 text-sm font-medium text-slate-900 hover:border-slate-300 focus-within:ring-2 focus-within:ring-slate-400">
            Upload folder
            {/* webkitdirectory is not in React's input props, so it is set on the element directly */}
            <input
              type="file"
              ref={(input) => input?.setAttribute('webkitdirectory', '')}
              onChange={handleFileInput}
              className="sr-only"
            />
          </label>
          <label className="flex h-11 cursor-pointer items-center gap-2 rounded-full bg-[#0a0b0f] px-[22px] text-sm font-medium text-white hover:bg-slate-800 focus-within:ring-2 focus-within:ring-slate-400">
            Upload files
            <input type="file" multiple onChange={handleFileInput} className="sr-only" />
          </label>
        </div>
      </header>

      <UploadTray request={uploadRequest} onFileUploaded={refreshAfterUpload} />

      {dropError && (
        <div role="alert" className="border-b border-red-100 bg-red-50 px-5 py-2 text-sm text-red-700 sm:px-10">{dropError}</div>
      )}

      {newFolderOpen && <NewFolderModal onClose={() => setNewFolderOpen(false)} onCreate={handleCreateFolder} />}

      {viewingFile && (
        <DocumentViewer workspaceId={workspaceId} file={viewingFile} onClose={() => setViewingFile(null)} />
      )}

      <div
        className="space-y-3 px-5 pb-10 pt-7 sm:px-10"
        onDragOver={handleDragOver}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
      >
        <nav aria-label="Folder path" className="flex flex-wrap items-center gap-2 pb-1 text-sm">
          {breadcrumb.map((crumb, i) => (
            <span key={crumb.id} className="flex items-center gap-2">
              {i > 0 && <ChevronRight size={13} className="text-slate-400" />}
              <button
                onClick={() => jumpToBreadcrumb(i)}
                className={i === breadcrumb.length - 1 ? 'font-semibold text-slate-900' : 'text-slate-500 hover:text-slate-900'}
              >
                {crumb.name}
              </button>
            </span>
          ))}
        </nav>

        {status === 'loading' && (
          <div className="flex items-center gap-2 text-sm text-slate-500">
            <Spinner size={15} />
            Loading…
          </div>
        )}
        {status === 'error' && <p role="alert" className="text-sm text-red-600">Couldn&apos;t load folder contents.</p>}

        {status === 'success' && contents && (
          <>
            {contents.subfolders.length === 0 && contents.files.length === 0 && (
              <p className="text-sm text-slate-500">This folder is empty.</p>
            )}

            {contents.subfolders.map((folder) => (
              <button
                key={folder.id}
                onClick={() => openFolder(folder)}
                className="flex w-full items-center gap-4 rounded-[14px] border border-[#e8e6df] bg-white px-[22px] py-[15px] text-left shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:border-[#c9c6bd]"
              >
                <span className="flex h-[42px] w-[42px] flex-shrink-0 items-center justify-center rounded-[11px] bg-slate-100 text-slate-500">
                  <FolderIcon size={18} strokeWidth={1.75} />
                </span>
                <span className="min-w-0 flex-1 truncate text-[15px] font-medium text-slate-900">{folder.name}</span>
                <ChevronRight size={16} strokeWidth={1.75} className="flex-shrink-0 text-slate-400" />
              </button>
            ))}

            {contents.files.map((file) => (
              <button
                key={file.id}
                onClick={() => setViewingFile(file)}
                className="flex w-full flex-wrap items-center gap-4 rounded-[14px] border border-[#e8e6df] bg-white px-[22px] py-[15px] text-left shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:border-[#c9c6bd]"
              >
                <FileTypeBadge extension={file.extension} />
                <span className="min-w-0 flex-1 basis-[220px]">
                  <span className="block truncate text-[15px] font-medium text-slate-900">{file.name}</span>
                  <span className="mt-1 block text-[12.5px] text-slate-500">
                    {formatBytes(file.size)}
                    {file.created_at && ` · ${new Date(file.created_at).toLocaleDateString()}`}
                  </span>
                </span>
                <span className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-[12.5px] font-medium capitalize ${statusPill(file.status)}`}>
                  {file.status === 'pending' || file.status === 'uploading' ? (
                    <Spinner size={12} />
                  ) : (
                    <span className="h-1.5 w-1.5 rounded-full bg-current" />
                  )}
                  {file.status}
                </span>
              </button>
            ))}

            <div
              className={`flex min-h-[88px] items-center justify-center rounded-[14px] border-[1.5px] border-dashed px-4 text-center text-sm text-slate-600 ${
                dragging ? 'border-slate-900 bg-white' : 'border-[#d6d2c6]'
              }`}
            >
              Drop files or folders here to add them to this folder
            </div>
          </>
        )}
      </div>
    </div>
  )
}
