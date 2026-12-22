import type { AgentMessage, BookingDraft, CleanerSearchResult, SearchParams } from '@/types/api'

// What the screen shows. The conversation the server needs (tool requests and results too) is kept separately.
export type Message = {
  id: string
  role: 'user' | 'assistant'
  text: string
  isError?: boolean
  // present on a bubble that shows search results as cards
  results?: CleanerSearchResult[]
  search?: SearchParams
  // present on a bubble that shows a booking draft with a confirm button
  draft?: BookingDraft
}

export const newMessage = (role: Message['role'], text: string, extra: Partial<Message> = {}): Message => ({
  id: crypto.randomUUID(),
  role,
  text,
  ...extra,
})

export const WELCOME = newMessage(
  'assistant',
  'היי! ספרי לי מה את מחפשת, למשל: "מנקה ביום ראשון בבוקר ל-3 שעות עד 80 ש״ח".',
)

// Turns the messages of one agent turn into bubbles:
//  - the customer's own message is skipped (it was shown the moment she sent it),
//  - a tool request is skipped (internal),
//  - the result of search_cleaners becomes a bubble of cards,
//  - the result of create_booking_draft becomes a draft card with a confirm button,
//  - the assistant's text becomes a text bubble.
export function toBubbles(newMessages: AgentMessage[]): Message[] {
  const bubbles: Message[] = []
  const lastArguments = new Map<string, string>() // tool name -> arguments of its latest request

  for (const message of newMessages) {
    if (message.role === 'assistant' && message.toolCall) {
      lastArguments.set(message.toolCall.name, message.toolCall.argumentsJson)
    } else if (message.role === 'tool' && message.toolName === 'search_cleaners') {
      const bubble = searchBubble(message.text, lastArguments.get('search_cleaners'))
      if (bubble) bubbles.push(bubble)
    } else if (message.role === 'tool' && message.toolName === 'create_booking_draft') {
      const draft = parseDraft(message.text)
      if (draft) bubbles.push(newMessage('assistant', 'הכנתי טיוטה להזמנה:', { draft }))
    } else if (message.role === 'assistant' && message.text.trim() !== '') {
      bubbles.push(newMessage('assistant', message.text))
    }
  }

  return bubbles
}

// Like the search result: JSON on success, plain text on an error (then there is no card, and the assistant explains).
function parseDraft(resultText: string): BookingDraft | null {
  try {
    const draft = JSON.parse(resultText) as BookingDraft
    return typeof draft.cleanerId === 'number' && draft.date && draft.start && draft.end ? draft : null
  } catch {
    return null
  }
}

// The tool answers with JSON on success and with plain text on an error; an error simply gets no cards
// (the assistant explains it in words).
function searchBubble(resultText: string, argumentsJson: string | undefined): Message | null {
  try {
    const results = JSON.parse(resultText) as CleanerSearchResult[]
    const args = JSON.parse(argumentsJson ?? '{}') as { date?: string; start?: string; hours?: number; maxPricePerHour?: number }
    if (!Array.isArray(results) || results.length === 0 || !args.date || !args.start || !args.hours) return null

    return newMessage('assistant', `מצאתי ${results.length} מנקות:`, {
      results,
      search: { date: args.date, start: args.start, hours: args.hours, maxPrice: args.maxPricePerHour ?? null },
    })
  } catch {
    return null
  }
}
