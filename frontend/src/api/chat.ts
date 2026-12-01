import { apiFetch } from '@/lib/api'
import type { AgentReply, AgentRequest } from '@/types/api'

export function sendAgentMessage(request: AgentRequest) {
  return apiFetch<AgentReply>('/api/agent/chat', { method: 'POST', body: request })
}
