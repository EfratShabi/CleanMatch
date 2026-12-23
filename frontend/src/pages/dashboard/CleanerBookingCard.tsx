import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { cancelBooking } from '@/api/bookings'
import { getCustomer } from '@/api/customers'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { getErrorMessage } from '@/lib/errors'
import { formatDate, hhmm } from '@/lib/time'
import type { Booking } from '@/types/api'

export function CleanerBookingCard({ booking }: { booking: Booking }) {
  const queryClient = useQueryClient()
  const [confirmingCancel, setConfirmingCancel] = useState(false)

  const cancelled = booking.status === 'Cancelled'
  const upcoming = !cancelled && !booking.isCompleted

  // The server shows a cleaner a customer only while their booking is active (a privacy rule), so for a finished or
  // cancelled booking this answers 403. That is expected, so there is no retry and the card falls back to a plain label.
  const customer = useQuery({
    queryKey: ['customer', booking.customersId],
    queryFn: ({ signal }) => getCustomer(booking.customersId, signal),
    enabled: upcoming,
    retry: false,
  })
  const customerName = customer.data ? `${customer.data.firstName} ${customer.data.lastName}` : 'לקוחה'

  const cancel = useMutation({
    mutationFn: () => cancelBooking(booking.bookingCode),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['bookings'] })
      void queryClient.invalidateQueries({ queryKey: ['search'] })
    },
  })

  return (
    <Card>
      <CardHeader>
        <CardTitle>{customerName}</CardTitle>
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

        {customer.data && (
          <p className="text-muted-foreground">
            {customer.data.city}, {customer.data.street} {customer.data.numberFlat} · {customer.data.phonNumber}
          </p>
        )}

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
      </CardContent>
    </Card>
  )
}
