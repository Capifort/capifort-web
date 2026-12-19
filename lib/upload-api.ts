import { apiFetch, getToken } from './api'

export interface UploadRecord {
  id: string
  workspace_id: string
  file_id: string | null
  upload_id: string | null
  filename: string
  total_size: number | null
  uploaded_size: number
  total_parts: number | null
  uploaded_parts: number
  status: string
  progress_percent: number
  metadata: Record<string, any>
  created_by: string | null
  created_at: string | null
  completed_at: string | null
}

export const getUploadStatus = (workspaceId: string, uploadId: string): Promise<UploadRecord> =>
  apiFetch(`/api/workspaces/${workspaceId}/uploads/${uploadId}`)

export const listUploads = (workspaceId: string, status?: string): Promise<UploadRecord[]> =>
  apiFetch(`/api/workspaces/${workspaceId}/uploads/list${status ? `?status=${status}` : ''}`)

export interface UploadBatchItem {
  client_id: string
  name: string
  relative_path: string | null
  folder_id: string | null
  size: number
  status: string
  upload_id: string | null
  file_id: string | null
  reason: string | null
  conflict: { existing_file_id: string; next_version_number: number } | null
}

export interface UploadBatch {
  id: string
  workspace_id: string
  folder_id: string
  status: string
  total_files: number
  total_bytes: number
  counts: Record<string, number>
  items: UploadBatchItem[]
  created_at: string | null
  completed_at: string | null
}

export interface UploadBatchFile {
  client_id: string
  name: string
  size: number
  mime_type: string | null
  relative_path: string | null
}

export const createUploadBatch = (
  workspaceId: string,
  folderId: string,
  files: UploadBatchFile[],
  emptyFolders: string[]
): Promise<UploadBatch> =>
  apiFetch(`/api/workspaces/${workspaceId}/uploads/batches`, {
    method: 'POST',
    body: JSON.stringify({ folder_id: folderId, files, empty_folders: emptyFolders }),
  })

export const getUploadBatch = (workspaceId: string, batchId: string): Promise<UploadBatch> =>
  apiFetch(`/api/workspaces/${workspaceId}/uploads/batches/${batchId}`)

export const skipUploadBatchItems = (
  workspaceId: string,
  batchId: string,
  uploadIds: string[]
): Promise<UploadBatch> =>
  apiFetch(`/api/workspaces/${workspaceId}/uploads/batches/${batchId}/skip`, {
    method: 'POST',
    body: JSON.stringify({ upload_ids: uploadIds }),
  })

export interface BatchFileSend {
  workspaceId: string
  batchId: string
  uploadId: string
  folderId: string
  file: File
  conflictPolicy: 'version' | 'rename'
  onProgress: (loadedBytes: number) => void
  onBytesSent: () => void
}

// XMLHttpRequest rather than apiFetch: fetch has no upload progress events.
export function sendBatchFile(send: BatchFileSend): { done: Promise<void>; abort: () => void } {
  const xhr = new XMLHttpRequest()
  const formData = new FormData()
  formData.append('upload', send.file)
  formData.append('folder_id', send.folderId)
  formData.append('conflict_policy', send.conflictPolicy)
  formData.append('batch_id', send.batchId)
  formData.append('upload_id', send.uploadId)

  const done = new Promise<void>((resolve, reject) => {
    xhr.upload.onprogress = (event) => send.onProgress(event.loaded)
    xhr.upload.onload = () => send.onBytesSent()
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) return resolve()
      let message = `Upload failed (${xhr.status})`
      try {
        const detail = JSON.parse(xhr.responseText)?.detail
        message = typeof detail === 'string' ? detail : detail?.message || message
      } catch {
        // Non-JSON error bodies (proxy pages) keep the status message
      }
      reject(Object.assign(new Error(message), { status: xhr.status }))
    }
    xhr.onerror = () => reject(new Error('Network error, check your connection'))
    xhr.onabort = () => reject(Object.assign(new Error('Cancelled'), { name: 'AbortError' }))
  })

  xhr.open('POST', `${process.env.NEXT_PUBLIC_API_URL || ''}/api/workspaces/${send.workspaceId}/files/upload`)
  xhr.withCredentials = true
  const token = getToken()
  if (token) xhr.setRequestHeader('Authorization', `Bearer ${token}`)
  xhr.send(formData)

  return { done, abort: () => xhr.abort() }
}
