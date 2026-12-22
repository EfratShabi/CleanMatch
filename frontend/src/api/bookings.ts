import { apiFetch } from '@/lib/api'
import type { Booking, BookingCreate } from '@/types/api'

export function createBooking(data: BookingCreate) {
  return apiFetch<Booking>('/api/bookings', { method: 'POST', body: data })
}

// The logged-in customer's own bookings, cancelled ones included.
export function getMyBookings(signal?: AbortSignal) {
  return apiFetch<Booking[]>('/api/bookings/mine', { signal })
}

export function cancelBooking(bookingCode: number) {
  return apiFetch<Booking>(`/api/bookings/${bookingCode}/cancel`, { method: 'POST' })
}
