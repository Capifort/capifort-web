'use client'

import { useEffect, useState } from 'react'
import { AlertTriangle, CheckCircle2, Plus, RefreshCw, X } from 'lucide-react'
import { Spinner } from '@/components/spinner'
import {
  getSupervisorTools,
  listAgents,
  onboardAgent,
  setAgentEnabled,
  type AgentRegistration,
  type RegisteredAgent,
  type SupervisorTools,
} from '@/lib/sherlock-api'

const TEMPLATE = {
  agent_id: 'sherlock.control',
  version: '1.0.0',
  name: 'Control agent',
  description: "Builds and amends the audit's control set.",
  input_schema: 'ControlSetRequest@1',
  output_schema: 'ControlSetResult@1',
  capabilities: [
    {
      id: 'control.build_set',
      description:
        "Build the control set for the processes the auditor asked about, from the control library and the client's RCM. Call this first.",
      emits: ['controls.built'],
      reasons: ['missing_rcm'],
      side_effects: 'none',
      idempotent: true,
    },
  ],
  execution: { mode: ['llm'], runtime: 'python', timeout_seconds: 900 },
  permissions: ['file.read', 'document.read'],
  resources: { max_parallel_tasks: 2, max_turns: 20, max_tool_calls: 40 },
  host: 'in_process',
  endpoint: 'sherlock.agents.control.agent:run',
}

const asJson = (value: unknown) => JSON.stringify(value, null, 2)

// A new version starts from the registered one, back in the shape it was registered in, with the patch raised
function registrationFromAgent(agent: RegisteredAgent): AgentRegistration {
  const [major, minor, patch] = agent.version.split('.').map(Number)
  return {
    agent_id: agent.agent_id,
    version: `${major}.${minor}.${(patch || 0) + 1}`,
    name: agent.name,
    description: agent.description,
    input_schema: agent.input_schema,
    output_schema: agent.output_schema,
    capabilities: agent.capabilities,
    execution: { mode: agent.execution_mode, runtime: agent.runtime, timeout_seconds: agent.timeout_seconds },
    permissions: agent.permissions,
    resources: { max_parallel_tasks: agent.max_parallel_tasks, ...(agent.limits || {}) },
    host: agent.host,
    endpoint: agent.endpoint,
  }
}

function parseRegistration(text: string): { registration?: AgentRegistration; error?: string } {
  if (!text.trim()) return { error: 'Paste the agent registration first.' }
  try {
    const value = JSON.parse(text)
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      return { error: 'The registration must be one JSON object, such as the template.' }
    }
    return { registration: value }
  } catch (error: any) {
    return { error: `Not valid JSON: ${error?.message || 'check the commas and quotes'}` }
  }
}

export function AgentsTab() {
  const [agents, setAgents] = useState<RegisteredAgent[] | null>(null)
  const [supervisor, setSupervisor] = useState<SupervisorTools | null>(null)
  const [loadError, setLoadError] = useState('')
  const [checking, setChecking] = useState(false)
  const [changingId, setChangingId] = useState<string | null>(null)
  const [actionError, setActionError] = useState('')
  const [draft, setDraft] = useState<string | null>(null)

  const loadAgents = async () => {
    setLoadError('')
    try {
      setAgents(await listAgents())
    } catch (error: any) {
      setLoadError(error?.message || 'Could not load the registered agents.')
    }
  }

  const checkSupervisor = async () => {
    setChecking(true)
    try {
      setSupervisor(await getSupervisorTools())
    } catch (error: any) {
      setLoadError(error?.message || 'Could not read what the supervisor sees.')
    } finally {
      setChecking(false)
    }
  }

  const refresh = () => Promise.all([loadAgents(), checkSupervisor()])

  useEffect(() => {
    refresh()
  }, [])

  const changeStatus = async (agent: RegisteredAgent) => {
    setChangingId(agent.id)
    setActionError('')
    try {
      await setAgentEnabled(agent.agent_id, agent.version, agent.status !== 'active')
      await refresh()
    } catch (error: any) {
      setActionError(error?.message || 'Could not change the agent.')
    } finally {
      setChangingId(null)
    }
  }

  return (
    <div className="max-w-5xl space-y-8">
      <SupervisorPanel supervisor={supervisor} checking={checking} onCheck={checkSupervisor} />

      <section>
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Registered agents</h2>
            <p className="mt-0.5 text-xs text-slate-500">Every version in the registry. A version never changes once registered.</p>
          </div>
          {draft === null && (
            <button
              onClick={() => setDraft('')}
              className="flex items-center gap-1.5 rounded-lg bg-violet-600 px-3 py-2 text-sm font-medium text-white hover:bg-violet-700"
            >
              <Plus size={15} /> Onboard agent
            </button>
          )}
        </div>

        {loadError && <p role="alert" className="mb-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{loadError}</p>}
        {actionError && <p role="alert" className="mb-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{actionError}</p>}

        {draft !== null && (
          <OnboardForm
            draft={draft}
            setDraft={setDraft}
            onClose={() => setDraft(null)}
            onDone={async () => {
              setDraft(null)
              await refresh()
            }}
          />
        )}

        {agents === null && !loadError && (
          <div className="flex items-center gap-2 text-sm text-slate-500"><Spinner size={16} /> Loading…</div>
        )}
        {agents?.length === 0 && (
          <p className="rounded-lg border border-dashed border-slate-200 px-4 py-8 text-center text-sm text-slate-500">
            No agents registered yet. The supervisor has only its own tools.
          </p>
        )}
        {agents && agents.length > 0 && (
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-left text-xs font-medium uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-2.5">Agent</th>
                  <th className="px-4 py-2.5">Version</th>
                  <th className="px-4 py-2.5">Capabilities</th>
                  <th className="px-4 py-2.5">Host</th>
                  <th className="px-4 py-2.5">Status</th>
                  <th className="px-4 py-2.5" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {agents.map((agent) => (
                  <tr key={agent.id}>
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-900">{agent.name}</p>
                      <p className="font-mono text-xs text-slate-500">{agent.agent_id}</p>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-700">{agent.version}</td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-700">
                      {agent.capabilities.map((capability) => capability.id).join(', ')}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">{agent.host}</td>
                    <td className="px-4 py-3">
                      <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${agent.status === 'active' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>
                        {agent.status === 'active' ? 'Active' : 'Disabled'}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right">
                      <button
                        onClick={() => setDraft(asJson(registrationFromAgent(agent)))}
                        className="mr-3 text-xs font-medium text-violet-700 hover:text-violet-900"
                      >
                        New version
                      </button>
                      <button
                        onClick={() => changeStatus(agent)}
                        disabled={changingId === agent.id}
                        className="text-xs font-medium text-slate-600 hover:text-slate-900 disabled:opacity-40"
                      >
                        {changingId === agent.id ? <Spinner size={12} /> : agent.status === 'active' ? 'Disable' : 'Enable'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}

function SupervisorPanel({ supervisor, checking, onCheck }: { supervisor: SupervisorTools | null; checking: boolean; onCheck: () => void }) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">What the supervisor sees</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            The tools a new audit loads, read from the registry the way the supervisor reads it. Running audits keep the tools they started with.
          </p>
        </div>
        <button
          onClick={onCheck}
          disabled={checking}
          className="flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
        >
          {checking ? <Spinner size={12} /> : <RefreshCw size={13} />} Check
        </button>
      </div>

      {!supervisor && checking && <div className="mt-4 flex items-center gap-2 text-sm text-slate-500"><Spinner size={14} /> Checking…</div>}
      {supervisor && (
        <div className="mt-4 space-y-3">
          <p className={`flex items-center gap-2 text-sm font-medium ${supervisor.ready ? 'text-emerald-700' : 'text-red-700'}`}>
            {supervisor.ready ? <CheckCircle2 size={16} /> : <AlertTriangle size={16} />}
            {supervisor.ready
              ? `Ready: ${supervisor.tools.length} tool${supervisor.tools.length === 1 ? '' : 's'} from ${supervisor.agents} agent${supervisor.agents === 1 ? '' : 's'}`
              : 'New audits will not start until these are fixed'}
          </p>
          {[...supervisor.problems, ...supervisor.warnings].map((message) => (
            <p key={message} className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">{message}</p>
          ))}
          {supervisor.tools.length === 0 && (
            <p className="text-xs text-slate-500">No agent tools. The supervisor can only read the audit's state and conclude controls.</p>
          )}
          {supervisor.tools.length > 0 && (
            <ul className="divide-y divide-slate-100 rounded-lg border border-slate-100">
              {supervisor.tools.map((tool) => (
                <li key={tool.tool_name} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2.5">
                  <span className="font-mono text-xs font-medium text-slate-900">{tool.tool_name}</span>
                  <span className="text-xs text-slate-500">{tool.agent_id} {tool.version}</span>
                  <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${tool.needs_approved_controls ? 'bg-amber-50 text-amber-800' : 'bg-sky-50 text-sky-700'}`}>
                    {tool.needs_approved_controls ? 'After controls are approved' : 'Any time'}
                  </span>
                  {!tool.reachable && <span className="rounded-full bg-red-50 px-2 py-0.5 text-[11px] font-medium text-red-700">Not reachable</span>}
                  <p className="w-full text-xs text-slate-600">{tool.description}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  )
}

function OnboardForm({
  draft,
  setDraft,
  onClose,
  onDone,
}: {
  draft: string
  setDraft: (draft: string) => void
  onClose: () => void
  onDone: () => void
}) {
  const [saving, setSaving] = useState(false)
  const [problems, setProblems] = useState<string[]>([])
  const [errorMessage, setErrorMessage] = useState('')

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    setProblems([])
    setErrorMessage('')
    const { registration, error } = parseRegistration(draft)
    if (!registration) {
      setErrorMessage(error || 'Not valid JSON.')
      return
    }
    setSaving(true)
    try {
      await onboardAgent(registration)
      onDone()
    } catch (error: any) {
      setProblems(error?.data?.detail?.problems || [])
      setErrorMessage(error?.message || 'Could not onboard the agent.')
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} className="mb-6 space-y-4 rounded-xl border border-violet-200 bg-white p-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">Onboard an agent</h3>
          <p className="mt-0.5 text-xs text-slate-500">
            Paste the agent&apos;s registration as JSON. <span className="font-mono">python -m sherlock.agents.subagent</span> in sherlock-agent prints the ones in <span className="font-mono">subagent.py</span>.
          </p>
        </div>
        <button type="button" onClick={onClose} aria-label="Close" className="text-slate-400 hover:text-slate-700"><X size={16} /></button>
      </div>

      <textarea
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        rows={24}
        spellCheck={false}
        aria-label="Agent registration JSON"
        placeholder={asJson(TEMPLATE)}
        className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 font-mono text-xs leading-5 text-slate-900 focus:border-violet-500 focus:bg-white focus:outline-none"
      />

      {errorMessage && (
        <div role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
          <p className="font-medium">{errorMessage}</p>
          {problems.length > 0 && (
            <ul className="mt-2 list-disc space-y-0.5 pl-5 text-xs">
              {problems.map((problem) => <li key={problem}>{problem}</li>)}
            </ul>
          )}
        </div>
      )}

      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setDraft(asJson(TEMPLATE))}
          className="text-xs font-medium text-violet-700 hover:text-violet-900"
        >
          Start from the template
        </button>
        <div className="flex gap-2">
          <button type="button" onClick={onClose} className="rounded-lg px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50">Cancel</button>
          <button type="submit" disabled={saving} className="flex items-center gap-2 rounded-lg bg-violet-600 px-4 py-2 text-sm font-medium text-white hover:bg-violet-700 disabled:opacity-40">
            {saving && <Spinner size={14} />} Onboard
          </button>
        </div>
      </div>
    </form>
  )
}
