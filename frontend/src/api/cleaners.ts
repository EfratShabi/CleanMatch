import { apiFetch } from '@/lib/api'
import type { CleanerProfile, Feedback } from '@/types/api'

export function getCleaner(id: number, signal?: AbortSignal) {
  return apiFetch<CleanerProfile>(`/api/cleaners/${id}`, { signal })
}

// All reviews; used to see which of my bookings already have one.
export function getAllFeedbacks(signal?: AbortSignal) {
  return apiFetch<Feedback[]>('/api/feedbacks', { signal })
}

export function createFeedback(data: { bookingCode: number; rating: number; textOfFeedback: string | null }) {
  return apiFetch<Feedback>('/api/feedbacks', { method: 'POST', body: data })
}

export function getCleanerFeedbacks(cleanerId: number, signal?: AbortSignal) {
  return apiFetch<Feedback[]>(`/api/feedbacks?cleanerId=${cleanerId}`, { signal })
}
