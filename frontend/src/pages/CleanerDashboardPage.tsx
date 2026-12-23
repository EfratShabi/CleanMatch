import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { getMyBookings } from '@/api/bookings'
import { useAuth } from '@/auth/useAuth'
import { getErrorMessage } from '@/lib/errors'
import { AvailabilityEditor } from '@/pages/dashboard/AvailabilityEditor'
import { CleanerBookingCard } from '@/pages/dashboard/CleanerBookingCard'
import type { Booking } from '@/types/api'

// Booking.date is "2026-12-27T00:00:00", so date and start time together give a sortable text.
const when = (b: Booking) => `${b.date.slice(0, 10)} ${b.startWork}`

export default function CleanerDashboardPage() {
  const { user } = useAuth()

  // The same request the customer's page makes: the server looks at the token and returns this cleaner's bookings.
  const bookings = useQuery({
    queryKey: ['bookings', 'mine'],
    queryFn: ({ signal }) => getMyBookings(signal),
    retry: false,
  })

  const all = bookings.data ?? []
  const upcoming = all.filter((b) => b.status !== 'Cancelled' && !b.isCompleted).sort((a, b) => when(a).localeCompare(when(b)))
  const finished = all.filter((b) => b.status !== 'Cancelled' && b.isCompleted).sort((a, b) => when(b).localeCompare(when(a)))
  const cancelled = all.filter((b) => b.status === 'Cancelled').sort((a, b) => when(b).localeCompare(when(a)))

  return (
    <main className="mx-auto max-w-xl space-y-6 p-6">
      <header className="flex items-center justify-between">
        <h1 className="text-lg font-medium">הדשבורד שלי</h1>
        <Link to="/" className="text-sm underline">לדף הבית</Link>
      </header>

      {user?.cleanerId != null && (
        <section className="space-y-3">
          <h2 className="font-medium">שעות עבודה</h2>
          <AvailabilityEditor cleanerId={user.cleanerId} />
        </section>
      )}

      {bookings.isLoading && <p>טוענת...</p>}
      {bookings.isError && <p className="text-destructive">{getErrorMessage(bookings.error)}</p>}
      {bookings.data && all.length === 0 && <p>עוד אין לך הזמנות.</p>}

      <Section title="הזמנות קרובות" bookings={upcoming} />
      <Section title="הסתיימו" bookings={finished} />
      <Section title="בוטלו" bookings={cancelled} />
    </main>
  )
}

function Section({ title, bookings }: { title: string; bookings: Booking[] }) {
  if (bookings.length === 0) return null

  return (
    <section className="space-y-3">
      <h2 className="font-medium">{title}</h2>
      {bookings.map((booking) => (
        <CleanerBookingCard key={booking.bookingCode} booking={booking} />
      ))}
    </section>
  )
}
