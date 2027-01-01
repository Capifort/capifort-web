import { apiFetch, getToken } from './api'

const API_URL = process.env.NEXT_PUBLIC_API_URL || ''

export type AuditStatus =
  | 'starting'
  | 'running'
  | 'needs_input'
  | 'awaiting_controls'
  | 'in_review'
  | 'completed'
  | 'failed'
  | 'cancelled'

export interface Investigation {
  id: string
  workspace_id: string
  question: string
  status: AuditStatus
  mode: string
  error: { message?: string; code?: string } | null
  created_at: string
  updated_at: string | null
}

export interface InvestigationDetail {
  investigation: Investigation
  last_event_id: number
}

export interface SherlockEvent {
  id: number
  type: string
  payload: Record<string, any>
  created_at: string
}

const base = (workspaceId: string) => `/api/workspaces/${workspaceId}/sherlock/investigations`

export const listInvestigations = (workspaceId: string, limit = 20): Promise<Investigation[]> =>
  apiFetch(`${base(workspaceId)}?limit=${limit}`)

export const getInvestigation = (workspaceId: string, investigationId: string): Promise<InvestigationDetail> =>
  apiFetch(`${base(workspaceId)}/${investigationId}`)

export const cancelInvestigation = (workspaceId: string, investigationId: string): Promise<InvestigationDetail> =>
  apiFetch(`${base(workspaceId)}/${investigationId}/cancel`, { method: 'POST' })

const auditsPath = (workspaceId: string) => `/api/workspaces/${workspaceId}/sherlock/audits`

export const startAudit = (workspaceId: string, request: string): Promise<Investigation> =>
  apiFetch(auditsPath(workspaceId), { method: 'POST', body: JSON.stringify({ request }) })

// The api only queues these three; their outcome arrives on the event stream
export const sendAuditMessage = (workspaceId: string, auditId: string, text: string): Promise<void> =>
  apiFetch(`${auditsPath(workspaceId)}/${auditId}/messages`, { method: 'POST', body: JSON.stringify({ text }) })

export const approveControls = (workspaceId: string, auditId: string, version: number): Promise<void> =>
  apiFetch(`${auditsPath(workspaceId)}/${auditId}/approve-controls`, {
    method: 'POST',
    body: JSON.stringify({ version }),
  })

// Dates as YYYY-MM-DD; both or neither
export const closeAudit = (
  workspaceId: string,
  auditId: string,
  periodStart: string,
  periodEnd: string
): Promise<void> =>
  apiFetch(`${auditsPath(workspaceId)}/${auditId}/close`, {
    method: 'POST',
    body: JSON.stringify({ period_start: periodStart || null, period_end: periodEnd || null }),
  })

export interface Workpaper {
  version: number
  based_on_version: number | null
  kind: 'draft' | 'signed' | 'correction'
  status: 'queued' | 'building' | 'ready' | 'failed'
  created_by: { id: string; name: string } | null
  created_at: string
  reason: string | null
  reviewed_by: { id: string; name: string } | null
  reviewed_at: string | null
  review_note: string | null
  size_bytes: number | null
  sha256: string | null
  error_message: string | null
  problems: string[]
  can_sign: boolean
}

const workpapersPath = (workspaceId: string, auditId: string) => `${base(workspaceId)}/${auditId}/workpapers`

// Newest version first
export const listWorkpapers = (workspaceId: string, auditId: string): Promise<Workpaper[]> =>
  apiFetch(workpapersPath(workspaceId, auditId))

// A correction needs a reason; the first workpaper of an older audit does not
export const createWorkpaper = (workspaceId: string, auditId: string, reason: string | null): Promise<void> =>
  apiFetch(workpapersPath(workspaceId, auditId), { method: 'POST', body: JSON.stringify({ reason }) })

export const retryWorkpaper = (workspaceId: string, auditId: string, version: number): Promise<void> =>
  apiFetch(`${workpapersPath(workspaceId, auditId)}/${version}/retry`, { method: 'POST' })

export const signWorkpaper = (workspaceId: string, auditId: string, version: number, note: string): Promise<void> =>
  apiFetch(`${workpapersPath(workspaceId, auditId)}/${version}/sign-off`, {
    method: 'POST',
    body: JSON.stringify({ note }),
  })

export const getWorkpaperDownload = (
  workspaceId: string,
  auditId: string,
  version: number
): Promise<{ url: string; expires_in: number }> =>
  apiFetch(`${workpapersPath(workspaceId, auditId)}/${version}/download`)

export async function streamInvestigationEvents(
  workspaceId: string,
  investigationId: string,
  afterId: number,
  onEvent: (event: SherlockEvent) => void,
  signal: AbortSignal
): Promise<'ended' | 'closed'> {
  const token = getToken()
  const response = await fetch(`${API_URL}${base(workspaceId)}/${investigationId}/events?after=${afterId}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    credentials: 'include',
    signal,
  })
  if (!response.ok || !response.body) {
    throw new Error(`Live updates failed (${response.status})`)
  }

  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  while (true) {
    const { value, done } = await reader.read()
    if (done) return 'closed'
    buffer += decoder.decode(value, { stream: true })
    const blocks = buffer.split('\n\n')
    buffer = blocks.pop() || ''
    for (const block of blocks) {
      const lines = block.split('\n')
      const eventName = lines.find((line) => line.startsWith('event: '))?.slice(7)
      const dataLine = lines.find((line) => line.startsWith('data: '))
      if (eventName === 'end') return 'ended'
      if (dataLine) onEvent(JSON.parse(dataLine.slice(6)))
    }
  }
}

export interface AgentCapability {
  id: string
  description: string
  input_schema?: string
  output_schema?: string
  emits?: string[]
  reasons?: string[]
  side_effects?: 'none' | 'creates_artifacts' | 'writes_external'
  idempotent?: boolean
}

export interface AgentRegistration {
  agent_id: string
  version: string
  name: string
  description: string
  input_schema: string
  output_schema: string
  capabilities: AgentCapability[]
  execution: { mode: string[]; runtime: string; timeout_seconds: number }
  permissions: string[]
  resources: Record<string, number>
  host: string
  endpoint: string
}

export interface RegisteredAgent {
  id: string
  agent_id: string
  version: string
  name: string
  description: string
  capabilities: AgentCapability[]
  input_schema: string
  output_schema: string
  execution_mode: string[]
  runtime: string
  timeout_seconds: number
  permissions: string[]
  max_parallel_tasks: number
  limits: Record<string, number>
  host: string
  endpoint: string
  status: 'active' | 'disabled'
  created_at: string
}

export interface SupervisorTool {
  tool_name: string
  capability: string
  description: string
  agent_id: string
  version: string
  host: string
  reachable: boolean
  needs_approved_controls: boolean
}

export interface SupervisorTools {
  ready: boolean
  agents: number
  tools: SupervisorTool[]
  problems: string[]
  warnings: string[]
}

const agentsPath = '/api/sherlock/agents'

export const listAgents = (): Promise<RegisteredAgent[]> => apiFetch(agentsPath)

export const onboardAgent = (registration: AgentRegistration): Promise<RegisteredAgent> =>
  apiFetch(agentsPath, { method: 'POST', body: JSON.stringify(registration) })

export const setAgentEnabled = (agentId: string, version: string, enabled: boolean): Promise<RegisteredAgent> =>
  apiFetch(`${agentsPath}/${agentId}/versions/${version}/${enabled ? 'enable' : 'disable'}`, { method: 'POST' })

export const getSupervisorTools = (): Promise<SupervisorTools> => apiFetch(`${agentsPath}/supervisor-tools`)

export interface EvidenceCitation {
  kind: 'passage' | 'rows' | 'fact' | 'calculation'
  file_id?: string
  file_version_id?: string
  file_name?: string
  location?: string
  page?: number | null
  bbox?: number[] | null
  quote?: string
  key?: string
  value?: string
  needs_review?: boolean
  dataset_id?: string
  // For rows: the places in the source files. For a calculation: how many rows it has
  places?: { file_name: string; sheet: string | null; page: number | null; rows: number[] }[]
  rows?: number
}

export interface EvidenceItem {
  evidence_id: string
  statement: string
  stance: 'supports' | 'contradicts' | 'context'
  citations: EvidenceCitation[]
  unverified_numbers: string[]
}

export interface TaskEvidence {
  task_id: string
  control_id: string | null
  created_at: string
  summary: string
  requirements: {
    number: number
    requirement: string
    status: 'met' | 'partial' | 'missing'
    evidence_ids: string[]
    note: string
  }[]
  evidence: EvidenceItem[]
  inconsistencies: { description: string; evidence_ids: string[] }[]
  missing: { what: string; why: string }[]
  datasets: {
    dataset_id: string
    description: string
    rows: number
    reconciliation: { status: string; expected?: Record<string, string>; actual?: Record<string, string> }
  }[]
}

export interface SourceFile {
  file_id: string
  file_version_id: string
  file_name: string
}

export interface DatasetDetail {
  id: string
  name: string
  row_count: number
  columns: string[]
  rows: (string | null)[][]
  rows_available: boolean
  code: { kind: 'sql' | 'python'; code: string; output: string | null; created_at: string } | null
  parents: { id: string; name: string; row_count: number }[]
  source_files: SourceFile[]
}

export const getTaskEvidence = (workspaceId: string, auditId: string, taskId: string): Promise<TaskEvidence> =>
  apiFetch(`${base(workspaceId)}/${auditId}/tasks/${taskId}/evidence`)

export const getDataset = (
  workspaceId: string,
  auditId: string,
  datasetId: string,
  sourceRows: number[] = []
): Promise<DatasetDetail> =>
  apiFetch(
    `${base(workspaceId)}/${auditId}/datasets/${datasetId}?${sourceRows.map((row) => `source_rows=${row}`).join('&')}`
  )
