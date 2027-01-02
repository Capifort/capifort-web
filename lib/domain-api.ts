import { apiFetch } from './api'

export interface Domain {
  id: string
  name: string
  entity_type: string
  created_at: string
}

export interface SwitchDomainResult {
  access_token: string
  token_type: string
  user: {
    id: string
    username: string
    email: string
    role?: string
    domain_id: string
    domain: Domain
    [key: string]: unknown
  }
}

export const listAdminDomains = (): Promise<Domain[]> => apiFetch('/api/domains/admin')

export const switchDomain = (domainId: string): Promise<SwitchDomainResult> =>
  apiFetch('/api/auth/switch-domain', {
    method: 'POST',
    body: JSON.stringify({ domain_id: domainId }),
  })

export const createDomain = (name: string, entityType: string): Promise<Domain> =>
  apiFetch('/api/domains', {
    method: 'POST',
    body: JSON.stringify({ name, entity_type: entityType }),
  })

export interface Organisation {
  id: string
  name: string
  entity_type: string
  workspace_count: number
  created_at: string
}

export const listOrganisations = (): Promise<Organisation[]> => apiFetch('/api/organisations')

export const createOrganisation = (organisation: {
  name: string
  entity_type: string
  email: string
  password: string
}): Promise<Organisation> =>
  apiFetch('/api/organisations', {
    method: 'POST',
    body: JSON.stringify(organisation),
  })
