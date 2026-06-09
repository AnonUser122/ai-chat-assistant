import type { Conversation, Message } from '../types'

const CONVERSATIONS_KEY = 'conversations'
const CURRENT_CONVERSATION_KEY = 'current_conversation_id'

export function saveConversations(conversations: Conversation[]): void {
  localStorage.setItem(CONVERSATIONS_KEY, JSON.stringify(conversations))
}

export function loadConversations(): Conversation[] {
  const saved = localStorage.getItem(CONVERSATIONS_KEY)
  if (!saved) return []
  
  try {
    return JSON.parse(saved)
  } catch {
    return []
  }
}

export function saveCurrentConversationId(id: string): void {
  localStorage.setItem(CURRENT_CONVERSATION_KEY, id)
}

export function loadCurrentConversationId(): string | null {
  return localStorage.getItem(CURRENT_CONVERSATION_KEY)
}

export function createNewConversation(): Conversation {
  return {
    id: `conv-${Date.now()}`,
    title: '新对话',
    messages: [],
    createdAt: Date.now(),
    updatedAt: Date.now(),
  }
}

export function generateConversationTitle(messages: Message[]): string {
  if (messages.length === 0) return '新对话'
  
  const firstUserMessage = messages.find(m => m.role === 'user')
  if (!firstUserMessage) return '新对话'
  
  const title = firstUserMessage.content.slice(0, 30)
  return title.length < firstUserMessage.content.length ? `${title}...` : title
}

export function exportConversation(conversation: Conversation): void {
  const content = conversation.messages
    .map(msg => {
      const role = msg.role === 'user' ? '用户' : 'AI'
      const timestamp = new Date(msg.timestamp).toLocaleString('zh-CN')
      return `[${timestamp}] ${role}:\n${msg.content}\n`
    })
    .join('\n---\n\n')
  
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `${conversation.title}-${new Date().toISOString().slice(0, 10)}.txt`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}
