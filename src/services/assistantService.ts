import { apiRequest } from './api'

export interface AssistantTurn {
  role: 'user' | 'assistant'
  content: string
}

export interface AssistantLink {
  label: string
  path: string
}

export interface AssistantReply {
  reply: string
  /** False when the AI was unavailable and a written help answer was used. */
  ai_written: boolean
  links: AssistantLink[]
}

/** Ask Charles, the help robot. Sends at most the last 12 turns. */
export function askAssistant(messages: AssistantTurn[], page: string): Promise<AssistantReply> {
  return apiRequest<AssistantReply>('assistant/chat', {
    method: 'POST',
    body: JSON.stringify({ messages: messages.slice(-12), page }),
  })
}
