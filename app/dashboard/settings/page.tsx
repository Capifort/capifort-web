'use client'

import { useState } from 'react'
import { MembersTab } from '@/components/settings/members-tab'
import { DomainTab } from '@/components/settings/domain-tab'
import { WorkspaceTab } from '@/components/settings/workspace-tab'
import { IngestionTab } from '@/components/settings/ingestion-tab'
import { AgentsTab } from '@/components/settings/agents-tab'
import { OrganisationTab } from '@/components/settings/organisation-tab'
import { useAuth } from '@/context/auth-context'

type SettingsTab = 'members' | 'domain' | 'workspace' | 'ingestion' | 'agents' | 'organisation'

const TABS: { id: SettingsTab; label: string }[] = [
  { id: 'members', label: 'Members' },
  { id: 'workspace', label: 'Workspace' },
  { id: 'ingestion', label: 'Ingestion' },
]

// Domains, the agent registry and the organisation list are global, so only platform admins manage them
const ADMIN_TABS: { id: SettingsTab; label: string }[] = [
  { id: 'domain', label: 'Domain' },
  { id: 'agents', label: 'Agents' },
  { id: 'organisation', label: 'Organisations' },
]

export default function SettingsPage() {
  const { user } = useAuth()
  const [activeTab, setActiveTab] = useState<SettingsTab>('members')
  const tabs = user?.role === 'admin' ? [...TABS, ...ADMIN_TABS] : TABS

  return (
    <div className="min-h-dvh">
      <div className="border-b border-slate-100 bg-white px-8 py-6">
        <h1 className="text-lg font-semibold text-slate-900">Settings</h1>
        <p className="mt-1 text-sm text-slate-500">Manage your organization's members and permissions.</p>

        <div className="mt-5 flex gap-1 border-b border-slate-100">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2 text-sm font-medium transition-colors ${
                activeTab === tab.id
                  ? 'border-b-2 border-violet-600 text-violet-700'
                  : 'border-b-2 border-transparent text-slate-500 hover:text-slate-700'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="px-8 py-8">
        {activeTab === 'members' && <MembersTab />}
        {activeTab === 'domain' && user?.role === 'admin' && <DomainTab />}
        {activeTab === 'workspace' && <WorkspaceTab />}
        {activeTab === 'ingestion' && <IngestionTab />}
        {activeTab === 'agents' && user?.role === 'admin' && <AgentsTab />}
        {activeTab === 'organisation' && user?.role === 'admin' && <OrganisationTab />}
      </div>
    </div>
  )
}
