import { useState } from 'react'
import type { FormEvent } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { createFeedback } from '@/api/cleaners'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { getErrorMessage } from '@/lib/errors'

type Props = {
  bookingCode: number
  cleanerId: number
}

export function ReviewForm({ bookingCode, cleanerId }: Props) {
  const queryClient = useQueryClient()
  const [rating, setRating] = useState(0)
  const [text, setText] = useState('')

  const mutation = useMutation({
    mutationFn: () => createFeedback({ bookingCode, rating, textOfFeedback: text.trim() === '' ? null : text.trim() }),
    onSuccess: () => {
      // The review list on this page, and the cleaner's profile (reviews and average rating), are now out of date.
      void queryClient.invalidateQueries({ queryKey: ['feedbacks'] })
      void queryClient.invalidateQueries({ queryKey: ['cleaner', cleanerId] })
    },
  })

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (rating === 0) return
    mutation.mutate()
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-2 border-t pt-3">
      <p className="text-sm font-medium">איך היה?</p>
      <div className="flex gap-1" role="radiogroup" aria-label="דירוג">
        {[1, 2, 3, 4, 5].map((value) => (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={rating === value}
            aria-label={`${value} מתוך 5`}
            className={`text-2xl ${value <= rating ? 'text-amber-500' : 'text-muted-foreground'}`}
            onClick={() => setRating(value)}
          >
            ★
          </button>
        ))}
      </div>
      <Input
        value={text}
        onChange={(e) => setText(e.target.value)}
        maxLength={500}
        placeholder="רוצה להוסיף כמה מילים? (לא חובה)"
        aria-label="חוות דעת"
      />
      {mutation.isError && <p className="text-sm text-destructive">{getErrorMessage(mutation.error)}</p>}
      <Button type="submit" size="sm" disabled={rating === 0 || mutation.isPending}>
        {mutation.isPending ? 'שולחת...' : 'שליחת חוות דעת'}
      </Button>
    </form>
  )
}
