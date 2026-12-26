import type { SherlockEvent } from './sherlock-api'

export interface AuditTask {
  id: string
  controlId: string | null
  capability: string
  status: string | null
  summary: string
}

export interface AuditEntry {
  key: string
  kind: 'auditor' | 'turn' | 'tasks' | 'note'
  text: string
  thinking?: string
  streamId?: string
  isLive?: boolean
  tasks?: AuditTask[]
}

export interface AuditControl {
  id: string
  objective: string
  description: string
  risk: string
  steps: string[]
  evidenceRequired: string[]
  isGenerated: boolean
}

export interface ControlConclusion {
  result: 'effective' | 'exception' | 'deferred'
  reason: string
  taskIds: string[]
}

export interface AuditState {
  status: string
  errorMessage: string
  controlVersion: number
  isApproved: boolean
  controls: AuditControl[]
  conclusions: Record<string, ControlConclusion>
  entries: AuditEntry[]
  refusedCloseEventId: number
}

export const emptyAudit = (status: string): AuditState => ({
  status,
  errorMessage: '',
  controlVersion: 0,
  isApproved: false,
  controls: [],
  conclusions: {},
  entries: [],
  refusedCloseEventId: 0,
})

export const auditTasks = (audit: AuditState) => audit.entries.flatMap((entry) => entry.tasks || [])

// Only a finished evidence task has stored evidence to open
export const hasEvidence = (task: AuditTask) => task.capability === 'evidence.collect' && task.status === 'completed'

export const openControls = (audit: AuditState) => audit.controls.filter((control) => !audit.conclusions[control.id])

function putEntry(audit: AuditState, entry: AuditEntry): AuditState {
  const exists = audit.entries.some((other) => other.key === entry.key)
  const entries = exists
    ? audit.entries.map((other) => (other.key === entry.key ? entry : other))
    : [...audit.entries, entry]
  return { ...audit, entries }
}

function putTask(audit: AuditState, turn: number, task: AuditTask): AuditState {
  const key = `tasks-${turn}`
  const tasks = audit.entries.find((entry) => entry.key === key)?.tasks || []
  const exists = tasks.some((other) => other.id === task.id)
  return putEntry(audit, {
    key,
    kind: 'tasks',
    text: '',
    tasks: exists ? tasks.map((other) => (other.id === task.id ? task : other)) : [...tasks, task],
  })
}

function toControl(detail: Record<string, any>): AuditControl {
  return {
    id: detail.control_id,
    objective: detail.control_objective || detail.control_id,
    description: detail.control_description || '',
    risk: detail.risk || '',
    steps: detail.test_steps?.length ? detail.test_steps : detail.test_program || [],
    evidenceRequired: detail.evidence_required || [],
    isGenerated: detail.origin === 'generated',
  }
}

// The whole audit is rebuilt by replaying its events, so a reload and a live turn share this code
export function applyAuditEvent(audit: AuditState, event: SherlockEvent): AuditState {
  const payload = event.payload || {}
  const turnKey = `turn-${payload.turn}`
  const addNote = (text: string) => putEntry(audit, { key: `note-${event.id}`, kind: 'note', text })

  switch (event.type) {
    case 'status.changed':
      return { ...audit, status: payload.status, errorMessage: payload.error?.message || '' }
    case 'turn.started':
      // A retried turn starts again with a new stream id, which clears the half-written text
      return putEntry(audit, {
        key: turnKey,
        kind: 'turn',
        text: '',
        thinking: '',
        streamId: payload.stream_id,
        isLive: true,
      })
    case 'turn.delta': {
      const turn = audit.entries.find((entry) => entry.key === turnKey)
      if (!turn?.isLive || turn.streamId !== payload.stream_id) return audit
      if (payload.kind === 'thinking') return putEntry(audit, { ...turn, thinking: turn.thinking + payload.text })
      return putEntry(audit, { ...turn, text: turn.text + payload.text })
    }
    case 'supervisor.turn':
      return putEntry(audit, { key: turnKey, kind: 'turn', text: payload.text || '', thinking: payload.thinking || '' })
    case 'task.started':
    case 'task.done':
      return putTask(audit, payload.turn, {
        id: payload.task_id,
        controlId: payload.control_id,
        capability: payload.capability,
        status: payload.status || null,
        summary: payload.summary || '',
      })
    case 'auditor.input':
      if (payload.action !== 'message') return audit
      return putEntry(audit, { key: `auditor-${event.id}`, kind: 'auditor', text: payload.text || '' })
    case 'controls.built': {
      const controls = (payload.details || []).map(toControl)
      // Matches the worker: a conclusion survives only while its control is unchanged
      const unchanged = controls.filter((control: AuditControl) =>
        audit.controls.some((other) => JSON.stringify(other) === JSON.stringify(control))
      )
      const conclusions = Object.fromEntries(
        unchanged
          .filter((control: AuditControl) => audit.conclusions[control.id])
          .map((control: AuditControl) => [control.id, audit.conclusions[control.id]])
      )
      return { ...audit, controlVersion: payload.version, isApproved: false, controls, conclusions }
    }
    case 'controls.approved':
      return { ...addNote(`Version ${payload.version} approved`), isApproved: true }
    case 'control.concluded':
      return {
        ...audit,
        conclusions: {
          ...audit.conclusions,
          [payload.control_id]: {
            result: payload.conclusion,
            reason: payload.reason || '',
            taskIds: payload.task_ids || [],
          },
        },
      }
    case 'close.refused':
      return { ...audit, refusedCloseEventId: event.id }
    default:
      return audit
  }
}
