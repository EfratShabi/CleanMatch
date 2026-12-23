export type Role = 'customer' | 'cleaner' | 'manager'

// POST /api/auth/login
export type LoginResponse = { token: string }

// POST /api/customers
export type CustomerSignup = {
  userName: string
  password: string
  idOfCustomer: number
  firstName: string
  lastName: string
  phonNumber: string
  city: string
  street: string
  mikud: string
  numberFlat: number
}

// POST /api/cleaners
export type CleanerSignup = {
  userName: string
  password: string
  idOfCleaner: number
  firstName: string
  lastName: string
  phonNumber: string
  city: string
  street: string
  mikud: string
  descriptionOnMe: string
  bornIsrael: boolean
  hebrewSpeaker: boolean
  pricePerHour: number
  upToKm: number
}

// GET /api/cleaners/search
export type SearchParams = {
  date: string // yyyy-MM-dd
  start: string // HH:mm
  hours: number
  maxPrice: number | null
}

export type CleanerSearchResult = {
  id: number
  firstName: string
  lastName: string
  city: string
  descriptionOnMe: string
  bornIsrael: boolean
  hebrewSpeaker: boolean
  pricePerHour: number
  totalPrice: number
  averageRating: number | null
  reviewCount: number
  distanceKm: number
  matchScore: number
}

// GET /api/cleaners/{id}
export type AvailabilitySlot = {
  id: number
  dayOfWeek: number // 0 = Sunday
  startTime: string // HH:mm:ss
  endTime: string
}

// PUT /api/cleaners/{id}/availability: the whole week is sent every time (the server replaces the old week).
export type AvailabilitySlotInput = {
  dayOfWeek: number // 0 = Sunday
  startTime: string // HH:mm:ss
  endTime: string
}

export type CleanerProfile = {
  id: number
  firstName: string
  lastName: string
  phonNumber: string | null // hidden unless there is an active booking with her
  city: string
  street: string | null
  descriptionOnMe: string
  bornIsrael: boolean
  hebrewSpeaker: boolean
  pricePerHour: number
  upToKm: number
  averageRating: number | null
  reviewCount: number
  arrAvailability: AvailabilitySlot[]
}

// GET /api/feedbacks?cleanerId={id}
export type Feedback = {
  id: number
  bookingCode: number
  cleanerId: number
  rating: number
  textOfFeedback: string | null
  createdAt: string
}

// POST /api/bookings (the customer is taken from the token, not sent)
export type BookingCreate = {
  date: string // yyyy-MM-ddT00:00:00
  startWork: string // HH:mm:ss
  endWork: string // HH:mm:ss
  cleanersId: number
}

export type Booking = {
  bookingCode: number
  totalPrice: number
  date: string
  startWork: string
  endWork: string
  customersId: number
  cleanersId: number
  status: string
  cancelledAt: string | null
  cancelledBy: string | null
  isCompleted: boolean
}

// The result of the agent's create_booking_draft tool. A draft is only checked, not booked.
export type BookingDraft = {
  cleanerId: number
  cleanerName: string
  date: string // yyyy-MM-dd
  start: string // HH:mm
  end: string // HH:mm
  hours: number
  pricePerHour: number
  totalPrice: number
  distanceKm: number
}

// POST /api/agent/chat
// One message of the conversation. Besides the texts it can be a tool request (role "assistant" with toolCall)
// or a tool result (role "tool"). The browser keeps all of them and sends them back, because the server keeps no memory.
export type AgentToolCall = {
  name: string
  argumentsJson: string
  providerData: string | null // opaque value that must travel back unchanged
}

export type AgentMessage = {
  role: 'user' | 'assistant' | 'tool'
  text: string
  toolCall: AgentToolCall | null
  toolName: string | null
}

export type AgentRequest = {
  text: string
  history: AgentMessage[]
}

export type AgentReply = {
  text: string
  newMessages: AgentMessage[]
}

// GET /api/customers/{id}. A cleaner may read it only while she has an active booking with that customer.
export type CustomerProfile = {
  id: number
  firstName: string
  lastName: string
  phonNumber: string
  city: string
  street: string
  mikud: string
  numberFlat: number
}

// GET /api/auth/me
export type Me = {
  userId: number
  userName: string
  role: Role
  cleanerId: number | null
  customerId: number | null
}
