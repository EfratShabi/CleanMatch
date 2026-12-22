import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { getMyBookings } from '@/api/bookings'
import { getAllFeedbacks } from '@/api/cleaners'
import { getErrorMessage } from '@/lib/errors'
import { BookingCard } from '@/pages/bookings/BookingCard'
import type { Booking } from '@/types/api'

// Booking.date is "2026-12-27T00:00:00", so date and start time together give a sortable text.
const when = (b: Booking) => `${b.date.slice(0, 10)} ${b.startWork}`

export default function MyBookingsPage() {
  const bookings = useQuery({
    queryKey: ['bookings', 'mine'],
    queryFn: ({ signal }) => getMyBookings(signal),
    retry: false,
  })
  // Which bookings already have a review (a booking can be reviewed once).
  const feedbacks = useQuery({
    queryKey: ['feedbacks', 'all'],
    queryFn: ({ signal }) => getAllFeedbacks(signal),
    retry: false,
  })
  const reviewed = new Set((feedbacks.data ?? []).map((f) => f.bookingCode))

  const all = bookings.data ?? []
  const upcoming = all.filter((b) => b.status !== 'Cancelled' && !b.isCompleted).sort((a, b) => when(a).localeCompare(when(b)))
  const finished = all.filter((b) => b.status !== 'Cancelled' && b.isCompleted).sort((a, b) => when(b).localeCompare(when(a)))
  const cancelled = all.filter((b) => b.status === 'Cancelled').sort((a, b) => when(b).localeCompare(when(a)))

  return (
    <main className="mx-auto max-w-xl space-y-6 p-6">
      <header className="flex items-center justify-between">
        <h1 className="text-lg font-medium">ההזמנות שלי</h1>
        <Link to="/" className="text-sm underline">לדף הבית</Link>
      </header>

      {bookings.isLoading && <p>טוענת...</p>}
      {bookings.isError && <p className="text-destructive">{getErrorMessage(bookings.error)}</p>}
      {bookings.data && all.length === 0 && (
        <p>
          עוד אין לך הזמנות. <Link to="/chat" className="underline">בואי נמצא מנקה</Link>
        </p>
      )}

      <Section title="קרובות" bookings={upcoming} reviewed={reviewed} />
      <Section title="הסתיימו" bookings={finished} reviewed={reviewed} />
      <Section title="בוטלו" bookings={cancelled} reviewed={reviewed} />
    </main>
  )
}

function Section({ title, bookings, reviewed }: { title: string; bookings: Booking[]; reviewed: Set<number> }) {
  if (bookings.length === 0) return null

  return (
    <section className="space-y-3">
      <h2 className="font-medium">{title}</h2>
      {bookings.map((booking) => (
        <BookingCard key={booking.bookingCode} booking={booking} alreadyReviewed={reviewed.has(booking.bookingCode)} />
      ))}
    </section>
  )
}
