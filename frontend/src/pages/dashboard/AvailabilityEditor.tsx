import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { getAvailability, saveAvailability } from '@/api/availability'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { getErrorMessage } from '@/lib/errors'
import { DAY_NAMES, hhmm } from '@/lib/time'
import type { AvailabilitySlot, AvailabilitySlotInput } from '@/types/api'

// The server keeps a flat list of ranges. The screen is easier to build with the ranges grouped by day.
type Range = { start: string; end: string } // "08:00"
type Week = Record<number, Range[]> // 0 (Sunday) .. 6 (Saturday)

function toWeek(slots: AvailabilitySlot[]): Week {
  const week: Week = { 0: [], 1: [], 2: [], 3: [], 4: [], 5: [], 6: [] }
  for (const slot of slots) {
    week[slot.dayOfWeek].push({ start: hhmm(slot.startTime), end: hhmm(slot.endTime) })
  }
  return week
}

function toSlots(week: Week): AvailabilitySlotInput[] {
  return Object.entries(week).flatMap(([day, ranges]) =>
    ranges.map((range) => ({ dayOfWeek: Number(day), startTime: `${range.start}:00`, endTime: `${range.end}:00` })),
  )
}

// Loads the saved week. The form below is drawn only after the data arrived, so its state starts with the real data.
export function AvailabilityEditor({ cleanerId }: { cleanerId: number }) {
  const query = useQuery({
    queryKey: ['availability', cleanerId],
    queryFn: ({ signal }) => getAvailability(cleanerId, signal),
    retry: false,
  })

  if (query.isLoading) return <p>טוענת...</p>
  if (query.isError) return <p className="text-destructive">{getErrorMessage(query.error)}</p>
  if (!query.data) return null

  return <AvailabilityForm cleanerId={cleanerId} initial={toWeek(query.data)} />
}

function AvailabilityForm({ cleanerId, initial }: { cleanerId: number; initial: Week }) {
  const queryClient = useQueryClient()
  const [week, setWeek] = useState<Week>(initial)
  const [problem, setProblem] = useState<string | null>(null)

  const save = useMutation({
    mutationFn: () => saveAvailability(cleanerId, toSlots(week)),
    onSuccess: () => {
      // The hours changed what the profile shows and which cleaners a search finds.
      void queryClient.invalidateQueries({ queryKey: ['availability', cleanerId] })
      void queryClient.invalidateQueries({ queryKey: ['cleaner', cleanerId] })
      void queryClient.invalidateQueries({ queryKey: ['search'] })
    },
  })

  // Every edit builds a NEW week object (never changes the old one), so React notices the change.
  function change(next: Week) {
    setWeek(next)
    setProblem(null)
    save.reset()
  }

  const addRange = (day: number) => change({ ...week, [day]: [...week[day], { start: '09:00', end: '12:00' }] })

  const removeRange = (day: number, index: number) =>
    change({ ...week, [day]: week[day].filter((_, i) => i !== index) })

  const editRange = (day: number, index: number, patch: Partial<Range>) =>
    change({ ...week, [day]: week[day].map((range, i) => (i === index ? { ...range, ...patch } : range)) })

  function handleSave() {
    const badDay = Object.entries(week).find(([, ranges]) => ranges.some((r) => r.start === '' || r.end === '' || r.start >= r.end))
    if (badDay) {
      setProblem(`ביום ${DAY_NAMES[Number(badDay[0])]}: שעת ההתחלה חייבת להיות לפני שעת הסיום.`)
      return
    }
    save.mutate()
  }

  return (
    <div className="space-y-4">
      {DAY_NAMES.map((name, day) => (
        <div key={day} className="space-y-2 border-b pb-3">
          <div className="flex items-center justify-between">
            <span className="font-medium">יום {name}</span>
            <Button type="button" variant="outline" size="sm" onClick={() => addRange(day)}>
              + טווח
            </Button>
          </div>

          {week[day].length === 0 && <p className="text-sm text-muted-foreground">יום חופש</p>}

          {week[day].map((range, index) => (
            <div key={index} className="flex items-center gap-2">
              <Input
                type="time"
                value={range.start}
                onChange={(e) => editRange(day, index, { start: e.target.value })}
                aria-label={`התחלה, יום ${name}`}
              />
              <span>עד</span>
              <Input
                type="time"
                value={range.end}
                onChange={(e) => editRange(day, index, { end: e.target.value })}
                aria-label={`סיום, יום ${name}`}
              />
              <Button type="button" variant="outline" size="sm" onClick={() => removeRange(day, index)} aria-label="הסרת טווח">
                ✕
              </Button>
            </div>
          ))}
        </div>
      ))}

      {problem && <p className="text-sm text-destructive">{problem}</p>}
      {save.isError && <p className="text-sm text-destructive">{getErrorMessage(save.error)}</p>}
      {save.isSuccess && <p className="text-sm">השעות נשמרו ✓</p>}

      <Button className="w-full" disabled={save.isPending} onClick={handleSave}>
        {save.isPending ? 'שומרת...' : 'שמירת שעות עבודה'}
      </Button>
    </div>
  )
}
