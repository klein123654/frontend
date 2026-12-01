import { API_ORIGIN, apiRequest } from './api'
import type { BrokerCredentialRecord, BrokerVerificationRecord } from './brokerCredentials'

export interface AdminPropertyImage {
  path: string
  alt_text?: string | null
  sort_order?: number
  is_primary?: boolean
}

export interface AdminPropertyRecord {
  id: number
  title: string
  status: string
  price: number | string
  address_line: string
  barangay: string | null
  city: string
  province: string
  created_at: string
  availability?: 'available' | 'reserved' | 'rented' | 'sold'
  availability_confirmed_at?: string | null
  review_notes?: string | null
  images?: AdminPropertyImage[]
  owner?: { id?: number; name: string; email: string }
  broker?: { id?: number; name: string; email: string } | null
}
export interface AdminUserRecord {
  id: number; name: string; email: string; role: string; account_status: string; created_at: string
}
export interface AdminVerificationRecord extends BrokerVerificationRecord {
  broker?: { id: number; name: string; email: string }
}
export interface AdminReportRecord {
  id: number; reason: string; details: string | null; status: string; reporter_name: string | null; reporter_email: string | null; created_at: string
}
export interface AdminPublisherApplication extends BrokerCredentialRecord {
  id: number
  requested_role: 'owner' | 'broker'
  ownership_type: string | null
  status: 'pending' | 'approved' | 'rejected'
  review_notes: string | null
  created_at: string
  applicant: { id: number; name: string; email: string; phone: string | null; role: string }
}

/** Safety limit: 20 pages of 100 records. Items awaiting review always come first. */
const MAX_ADMIN_PAGES = 20

/** Load every page of an admin list so no record is cut off after the first page. */
async function list<T>(path: string): Promise<T[]> {
  const rows: T[] = []
  for (let page = 1; page <= MAX_ADMIN_PAGES; page++) {
    const response = await apiRequest<{ data: T[]; meta?: { last_page: number } }>(`${path}?per_page=100&page=${page}`)
    rows.push(...response.data)
    if (!response.meta || page >= response.meta.last_page) break
  }
  return rows
}
export const fetchAdminProperties = () => list<AdminPropertyRecord>('admin/properties')

export function resolveAdminImageUrl(path: string): string {
  if (/^https?:\/\//i.test(path)) return path
  return path.startsWith('/') ? `${API_ORIGIN}${path}` : `${API_ORIGIN}/${path}`
}
export const fetchAdminUsers = () => list<AdminUserRecord>('admin/users')
export const fetchAdminVerifications = () => list<AdminVerificationRecord>('admin/verifications')
export const fetchAdminReports = () => list<AdminReportRecord>('admin/reports')
export const fetchAdminPublisherApplications = () => list<AdminPublisherApplication>('admin/publisher-applications')
export const fetchAdminSummary = () => apiRequest<{ data: Record<string, number> }>('admin/dashboard')

export function reviewProperty(id: number, status: 'published' | 'rejected', review_notes = '') {
  return apiRequest(`admin/properties/${id}`, { method: 'PATCH', body: JSON.stringify({ status, review_notes }) })
}
export function unpublishAdminProperty(id: number, review_notes: string) {
  return apiRequest(`admin/properties/${id}/unpublish`, {
    method: 'PATCH',
    body: JSON.stringify({ review_notes }),
  })
}
export function deleteAdminProperty(id: number, reason: string) {
  return apiRequest(`admin/properties/${id}`, {
    method: 'DELETE',
    body: JSON.stringify({ reason: reason || null }),
  })
}
export interface DeleteUserInput {
  /** The administrator's own password, to confirm. */
  password: string
  reason?: string
  notify_user?: boolean
}

export function deleteUserAccount(id: number, input: DeleteUserInput) {
  return apiRequest<{ message: string }>(`admin/users/${id}`, { method: 'DELETE', body: JSON.stringify(input) })
}

export function setUserAccountStatus(id: number, account_status: 'active' | 'suspended') {
  return apiRequest(`admin/users/${id}`, { method: 'PATCH', body: JSON.stringify({ account_status }) })
}
export function reviewBroker(id: number, status: 'verified' | 'rejected', review_notes = '') {
  return apiRequest<{ data: AdminVerificationRecord }>(`admin/verifications/${id}`, { method: 'PATCH', body: JSON.stringify({ status, review_notes }) })
}
export function recordDhsudCheck(id: number, result: 'active' | 'inactive', review_notes = '') {
  return apiRequest<{ data: AdminVerificationRecord }>(`admin/verifications/${id}/dhsud-check`, {
    method: 'POST',
    body: JSON.stringify({ result, review_notes }),
  })
}
export function reviewPublisherApplication(id: number, status: 'approved' | 'rejected', review_notes = '') {
  return apiRequest<{ data: AdminPublisherApplication }>(`admin/publisher-applications/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({ status, review_notes }),
  })
}
export function setReportStatus(id: number, status: 'open' | 'in_progress' | 'resolved', resolution_notes = '') {
  return apiRequest(`admin/reports/${id}`, { method: 'PATCH', body: JSON.stringify({ status, resolution_notes }) })
}
