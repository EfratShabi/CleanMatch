import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { cancelBooking } from '@/api/bookings'
import { getCleaner } from '@/api/cleaners'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { getErrorMessage } from '@/lib/errors'
import { formatDate, hhmm } from '@/lib/time'
import { ReviewForm } from '@/pages/bookings/ReviewForm'
import type { Booking } from '@/types/api'

type Props = {
  booking: Booking
  alreadyReviewed: boolean
}

export function BookingCard({ booking, alreadyReviewed }: Props) {
  const queryClient = useQueryClient()
  const [confirmingCancel, setConfirmingCancel] = useState(false)

  // The same query key as the profile page, so a cleaner already seen there comes from the cache.
  const cleaner = useQuery({
    queryKey: ['cleaner', booking.cleanersId],
    queryFn: ({ signal }) => getCleaner(booking.cleanersId, signal),
    retry: false,
  })
  const cleanerName = cleaner.data ? `${cleaner.data.firstName} ${cleaner.data.lastName}` : 'מנקה'

  const cancelled = booking.status === 'Cancelled'
  const upcoming = !cancelled && !booking.isCompleted

  const cancel = useMutation({
    mutationFn: () => cancelBooking(booking.bookingCode),
    onSuccess: () => {
      // The booking changed, and the cleaner is free again, so cached searches are out of date too.
      void queryClient.invalidateQueries({ queryKey: ['bookings'] })
      void queryClient.invalidateQueries({ queryKey: ['search'] })
    },
  })

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <Link to={`/cleaners/${booking.cleanersId}`} className="underline">{cleanerName}</Link>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2 text-sm">
        <p>
          {formatDate(booking.date)} · {hhmm(booking.startWork)}–{hhmm(booking.endWork)}
        </p>
        <p>
          {booking.totalPrice} ₪ ·{' '}
          <span className={cancelled ? 'text-destructive' : ''}>
            {cancelled ? 'בוטלה' : booking.isCompleted ? 'הסתיימה' : 'מאושרת'}
          </span>
        </p>
        {cancelled && booking.cancelledBy && <p className="text-muted-foreground">בוטלה על ידי: {cancelledByLabel(booking.cancelledBy)}</p>}

        {upcoming && !confirmingCancel && (
          <Button variant="outline" size="sm" onClick={() => setConfirmingCancel(true)}>
            ביטול הזמנה
          </Button>
        )}
        {upcoming && confirmingCancel && (
          <div className="space-y-2">
            <p>לבטל את ההזמנה?</p>
            {cancel.isError && <p className="text-destructive">{getErrorMessage(cancel.error)}</p>}
            <div className="flex gap-2">
              <Button size="sm" disabled={cancel.isPending} onClick={() => cancel.mutate()}>
                {cancel.isPending ? 'מבטלת...' : 'כן, לבטל'}
              </Button>
              <Button variant="outline" size="sm" disabled={cancel.isPending} onClick={() => setConfirmingCancel(false)}>
                לא
              </Button>
            </div>
          </div>
        )}

        {booking.isCompleted && !cancelled && (
          alreadyReviewed
            ? <p className="text-muted-foreground">כתבת חוות דעת על ההזמנה הזו ✓</p>
            : <ReviewForm bookingCode={booking.bookingCode} cleanerId={booking.cleanersId} />
        )}
      </CardContent>
    </Card>
  )
}

function cancelledByLabel(by: string): string {
  switch (by) {
    case 'Customer': return 'את'
    case 'Cleaner': return 'המנקה'
    default: return 'המערכת'
  }
}
