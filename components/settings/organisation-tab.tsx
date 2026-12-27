'use client'

import { useEffect, useState } from 'react'
import { Building2, Plus } from 'lucide-react'
import { createOrganisation, listOrganisations, type Organisation } from '@/lib/domain-api'
import { Spinner } from '@/components/spinner'

const EMPTY_FORM = { name: '', entity_type: 'business', email: '', password: '' }
const INPUT_CLASS =
  'w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-violet-400 focus:outline-none'

export function OrganisationTab() {
  const [organisations, setOrganisations] = useState<Organisation[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [form, setForm] = useState(EMPTY_FORM)
  const [creating, setCreating] = useState(false)
  const [createError, setCreateError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    listOrganisations()
      .then(setOrganisations)
      .catch((err: any) => setLoadError(err.message || 'Failed to load organisations.'))
      .finally(() => setLoading(false))
  }, [])

  const submitOrganisation = async (event: React.FormEvent) => {
    event.preventDefault()
    setCreateError('')
    setSuccess('')
    setCreating(true)
    try {
      const organisation = await createOrganisation(form)
      setOrganisations((previous) => [organisation, ...previous])
      setSuccess(`Created ${organisation.name}. ${form.email.trim().toLowerCase()} can now log in with the password you set.`)
      setForm(EMPTY_FORM)
    } catch (err: any) {
      setCreateError(err.message || 'Failed to create organisation.')
    } finally {
      setCreating(false)
    }
  }

  return (
    <div className="space-y-4">
      <form onSubmit={submitOrganisation} className="rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
          <Plus size={16} strokeWidth={1.9} className="text-violet-600" />
          Create organisation
        </h2>
        <p className="mt-1 text-sm text-slate-500">Creates the domain, its first workspace and an owner who logs in with this email.</p>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <label className="text-xs font-medium text-slate-500">
            <span className="mb-1.5 block">Domain name</span>
            <input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
              pattern=".*\S.*"
              maxLength={120}
              placeholder="Acme Ltd"
              className={INPUT_CLASS}
            />
          </label>
          <label className="text-xs font-medium text-slate-500">
            <span className="mb-1.5 block">Type</span>
            <select
              value={form.entity_type}
              onChange={(e) => setForm({ ...form, entity_type: e.target.value })}
              className={INPUT_CLASS}
            >
              <option value="business">Business</option>
              <option value="enterprise">Enterprise</option>
            </select>
          </label>
          <label className="text-xs font-medium text-slate-500">
            <span className="mb-1.5 block">User email</span>
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              required
              maxLength={50}
              autoComplete="off"
              placeholder="alice@acme.com"
              className={INPUT_CLASS}
            />
          </label>
          <label className="text-xs font-medium text-slate-500">
            <span className="mb-1.5 block">Password</span>
            <input
              type="password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              required
              minLength={8}
              maxLength={72}
              autoComplete="new-password"
              placeholder="At least 8 characters"
              className={INPUT_CLASS}
            />
          </label>
        </div>

        {createError && <p role="alert" className="mt-4 text-sm text-red-600">{createError}</p>}
        {success && <p role="status" className="mt-4 text-sm text-violet-700">{success}</p>}

        <button
          type="submit"
          disabled={creating}
          className="mt-5 flex items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
        >
          {creating && <Spinner size={14} />}
          {creating ? 'Creating…' : 'Create organisation'}
        </button>
      </form>

      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <Building2 size={16} strokeWidth={1.9} className="text-violet-600" />
            Organisations
          </h2>
          {!loading && !loadError && <span className="text-xs text-slate-400">{organisations.length} total</span>}
        </div>

        {loading ? (
          <div className="flex items-center gap-2 text-sm text-slate-400">
            <Spinner size={15} />
            Loading organisations…
          </div>
        ) : loadError ? (
          <p role="alert" className="text-sm text-red-600">{loadError}</p>
        ) : organisations.length === 0 ? (
          <p className="text-sm text-slate-400">No organisations yet.</p>
        ) : (
          <div className="-mx-2 overflow-x-auto">
            <table className="w-full min-w-[560px] text-left">
              <thead>
                <tr className="border-b border-slate-100 text-xs text-slate-400">
                  <th className="px-2 py-2 font-medium">Organisation</th>
                  <th className="px-2 py-2 font-medium">Type</th>
                  <th className="px-2 py-2 font-medium">Workspaces</th>
                  <th className="px-2 py-2 font-medium">Created</th>
                </tr>
              </thead>
              <tbody>
                {organisations.map((organisation) => (
                  <tr key={organisation.id} className="border-b border-slate-50 text-sm">
                    <td className="px-2 py-3 font-medium text-slate-700">{organisation.name}</td>
                    <td className="px-2 py-3 capitalize text-slate-500">{organisation.entity_type}</td>
                    <td className="px-2 py-3 tabular-nums text-slate-700">{organisation.workspace_count}</td>
                    <td className="px-2 py-3 text-xs text-slate-400">
                      {new Date(organisation.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
