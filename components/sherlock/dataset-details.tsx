'use client'

import { useEffect, useState } from 'react'
import { FileText } from 'lucide-react'
import { Spinner } from '@/components/spinner'
import { type DatasetDetail, getDataset, type SourceFile } from '@/lib/sherlock-api'

const CODE_LABELS = { sql: 'SQL', python: 'Python' }

export function DatasetDetails({
  workspaceId,
  auditId,
  datasetId,
  sourceRows,
  onOpenFile,
}: {
  workspaceId: string
  auditId: string
  datasetId: string
  sourceRows?: number[]
  onOpenFile: (file: SourceFile) => void
}) {
  const [dataset, setDataset] = useState<DatasetDetail | null>(null)
  const [errorMessage, setErrorMessage] = useState('')
  const [openParentId, setOpenParentId] = useState<string | null>(null)
  const rowsKey = (sourceRows || []).join(',')

  useEffect(() => {
    let isCurrent = true
    setDataset(null)
    setErrorMessage('')
    getDataset(workspaceId, auditId, datasetId, rowsKey ? rowsKey.split(',').map(Number) : [])
      .then((loadedDataset) => isCurrent && setDataset(loadedDataset))
      .catch((error) => isCurrent && setErrorMessage(error?.message || 'Could not load this data.'))
    return () => {
      isCurrent = false
    }
  }, [workspaceId, auditId, datasetId, rowsKey])

  if (errorMessage) {
    return <p role="alert" className="mt-2 text-sm text-red-700">{errorMessage}</p>
  }
  if (!dataset) {
    return (
      <p className="mt-2 flex items-center gap-2 text-sm text-slate-600">
        <Spinner size={14} /> Loading…
      </p>
    )
  }

  const rowsLabel = rowsKey
    ? `${dataset.rows.length} cited ${dataset.rows.length === 1 ? 'row' : 'rows'}`
    : dataset.rows.length < dataset.row_count
      ? `First ${dataset.rows.length} of ${dataset.row_count.toLocaleString()} rows`
      : `${dataset.row_count.toLocaleString()} ${dataset.row_count === 1 ? 'row' : 'rows'}`

  return (
    <div className="mt-2 space-y-3 rounded-xl border border-[#e8e6df] bg-[#faf9f6] p-3 text-sm">
      {!dataset.rows_available && <p className="text-slate-600">The rows of this data are no longer stored.</p>}
      {dataset.rows_available && (
        <div>
          <p className="mb-1.5 text-[13px] text-slate-600">{rowsLabel}</p>
          <div className="max-h-72 overflow-auto rounded-lg border border-[#e8e6df] bg-white">
            <table className="w-full text-left text-[13px]">
              <thead className="sticky top-0 bg-white">
                <tr>
                  {dataset.columns.map((column, index) => (
                    <th key={index} className="whitespace-nowrap border-b border-[#e8e6df] px-2.5 py-1.5 font-medium">
                      {column}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {dataset.rows.map((row, rowIndex) => (
                  <tr key={rowIndex} className="border-b border-[#f1efe9] last:border-b-0">
                    {row.map((cell, index) => (
                      <td key={index} className="max-w-64 truncate whitespace-nowrap px-2.5 py-1.5" title={cell || undefined}>
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {dataset.code && (
        <details>
          <summary className="cursor-pointer text-[13px] font-medium">
            {CODE_LABELS[dataset.code.kind]} that made this
          </summary>
          <pre className="mt-1.5 max-h-72 overflow-auto whitespace-pre-wrap break-words rounded-lg bg-[#0a0b0f] p-3 text-xs leading-5 text-slate-100">
            {dataset.code.code}
          </pre>
          {dataset.code.kind === 'python' && dataset.code.output && (
            <pre className="mt-1.5 max-h-40 overflow-auto whitespace-pre-wrap break-words rounded-lg border border-[#e8e6df] bg-white p-3 text-xs leading-5">
              {dataset.code.output}
            </pre>
          )}
        </details>
      )}

      {(dataset.source_files.length > 0 || dataset.parents.length > 0) && (
        <div>
          <p className="text-[13px] font-medium">Made from</p>
          <ul className="mt-1 space-y-1">
            {dataset.source_files.map((file) => (
              <li key={file.file_version_id}>
                <button onClick={() => onOpenFile(file)} className="inline-flex items-center gap-1.5 text-left text-sky-700 hover:underline">
                  <FileText size={14} strokeWidth={1.75} className="flex-shrink-0" />
                  {file.file_name}
                </button>
              </li>
            ))}
            {dataset.parents.map((parent) => (
              <li key={parent.id}>
                <button
                  onClick={() => setOpenParentId(openParentId === parent.id ? null : parent.id)}
                  aria-expanded={openParentId === parent.id}
                  className="text-left text-sky-700 hover:underline"
                >
                  {parent.name}, {parent.row_count.toLocaleString()} rows
                </button>
                {openParentId === parent.id && (
                  <DatasetDetails workspaceId={workspaceId} auditId={auditId} datasetId={parent.id} onOpenFile={onOpenFile} />
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
