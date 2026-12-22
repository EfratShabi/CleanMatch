import { useMutation, useQueryClient } from '@tanstack/react-query'
import { createBooking } from '@/api/bookings'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { getErrorMessage } from '@/lib/errors'
import { formatDate } from '@/lib/time'
import type { Booking, BookingDraft } from '@/types/api'

type Props = {
  draft: BookingDraft
  onBooked: (booking: Booking) => void
}

// The only place where the chat creates a real booking, and only when the customer presses the button.
// The server checks everything again at that moment (a draft is only an early check).
export function DraftCard({ draft, onBooked }: Props) {
  const queryClient = useQueryClient()

  const mutation = useMutation({
    mutationFn: () =>
      createBooking({
        date: `${draft.date}T00:00:00`,
        startWork: `${draft.start}:00`,
        endWork: `${draft.end}:00`,
        cleanersId: draft.cleanerId,
      }),
    onSuccess: (booking) => {
      // The cleaner is no longer free at that time, so cached search results are out of date.
      void queryClient.invalidateQueries({ queryKey: ['search'] })
      onBooked(booking)
    },
  })

  return (
    <Card>
      <CardHeader>
        <CardTitle>{draft.cleanerName}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2 text-sm">
        <p>
          {formatDate(draft.date)} · {draft.start}–{draft.end} ({draft.hours} שעות)
        </p>
        <p>
          מחיר: <strong>{draft.totalPrice} ₪</strong> ({draft.pricePerHour} ₪ לשעה)
        </p>

        {mutation.isSuccess ? (
          <p className="font-medium">ההזמנה נקלטה ✓ מספר הזמנה {mutation.data.bookingCode}</p>
        ) : (
          <>
            {mutation.isError && <p className="text-destructive">{getErrorMessage(mutation.error)}</p>}
            <Button className="w-full" disabled={mutation.isPending} onClick={() => mutation.mutate()}>
              {mutation.isPending ? 'שולחת...' : 'אשרי הזמנה'}
            </Button>
          </>
        )}
      </CardContent>
    </Card>
  )
}
