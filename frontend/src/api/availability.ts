import { apiFetch } from '@/lib/api'
import type { AvailabilitySlot, AvailabilitySlotInput } from '@/types/api'

export function getAvailability(cleanerId: number, signal?: AbortSignal) {
  return apiFetch<AvailabilitySlot[]>(`/api/cleaners/${cleanerId}/availability`, { signal })
}

// Replaces the whole week. The server answers 409 if a future booking would fall outside the new hours.
export function saveAvailability(cleanerId: number, slots: AvailabilitySlotInput[]) {
  return apiFetch<AvailabilitySlot[]>(`/api/cleaners/${cleanerId}/availability`, { method: 'PUT', body: slots })
}
