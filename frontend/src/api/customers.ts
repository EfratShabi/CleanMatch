import { apiFetch } from '@/lib/api'
import type { CustomerProfile } from '@/types/api'

export function getCustomer(id: number, signal?: AbortSignal) {
  return apiFetch<CustomerProfile>(`/api/customers/${id}`, { signal })
}
