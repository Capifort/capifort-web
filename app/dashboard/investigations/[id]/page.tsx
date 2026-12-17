'use client'

import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import { useAuth } from '@/context/auth-context'
import { Spinner } from '@/components/spinner'
import { AuditWorkspace } from '@/components/sherlock/audit-workspace'
import { getInvestigation, type Investigation } from '@/lib/sherlock-api'

export default function AuditPage() {
  const { id } = useParams<{ id: string }>()
  const { user } = useAuth()
  const workspaceId = user?.current_workspace_id || null
  const [audit, setAudit] = useState<Investigation | null>(null)
  const [errorMessage, setErrorMessage] = useState('')

  useEffect(() => {
    if (!workspaceId || !id) return
    setAudit(null)
    setErrorMessage('')
    getInvestigation(workspaceId, id)
      .then((detail) => setAudit(detail.investigation))
      .catch((error) => setErrorMessage(error?.message || 'Could not load this audit.'))
  }, [workspaceId, id])

  if (!workspaceId) {
    return <p className="px-8 py-8 text-sm text-slate-500">Select a workspace to see its audits.</p>
  }
  if (errorMessage) {
    return <p role="alert" className="px-8 py-8 text-sm text-red-700">{errorMessage}</p>
  }
  if (!audit) {
    return (
      <div className="flex items-center gap-2 px-8 py-8 text-sm text-slate-500">
        <Spinner size={16} /> Loading…
      </div>
    )
  }
  return <AuditWorkspace key={id} workspaceId={workspaceId} audit={audit} />
}
