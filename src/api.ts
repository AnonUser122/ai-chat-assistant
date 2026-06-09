import type { Message } from './types'

const CHAT_API_URL = '/api/chat'

type QwenStreamChoice = {
  delta?: {
    content?: string
  }
}

type QwenStreamChunk = {
  choices?: QwenStreamChoice[]
}

export type ChatStreamOptions = {
  signal?: AbortSignal
  onDelta?: (content: string) => void
  onComplete?: (content: string) => void
}

export async function streamChatCompletion(
  messages: Message[],
  options: ChatStreamOptions = {},
) {
  const response = await fetch(CHAT_API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      stream: true,
      messages: messages.map(({ role, content }) => ({ role, content })),
    }),
    signal: options.signal,
  })

  if (!response.ok) {
    const errorText = await response.text().catch(() => '')
    throw new Error(errorText || `千问 API 请求失败：${response.status}`)
  }

  if (!response.body) {
    throw new Error('浏览器不支持流式响应，或接口未返回可读取的数据流。')
  }

  const reader = response.body.getReader()
  const decoder = new TextDecoder('utf-8')
  let buffer = ''
  let fullContent = ''

  while (true) {
    const { value, done } = await reader.read()

    if (done) {
      break
    }

    buffer += decoder.decode(value, { stream: true })
    const lines = buffer.split('\n')
    buffer = lines.pop() ?? ''

    for (const line of lines) {
      const trimmedLine = line.trim()

      if (!trimmedLine.startsWith('data:')) {
        continue
      }

      const data = trimmedLine.slice(5).trim()

      if (!data || data === '[DONE]') {
        continue
      }

      const chunk = JSON.parse(data) as QwenStreamChunk
      const delta = chunk.choices?.[0]?.delta?.content

      if (!delta) {
        continue
      }

      fullContent += delta
      options.onDelta?.(delta)
    }
  }

  options.onComplete?.(fullContent)
  return fullContent
}

export async function generateChatTitle(messages: Message[]): Promise<string> {
  const response = await fetch(CHAT_API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      stream: false,
      messages: [
        {
          role: 'user',
          content: `请根据以下对话内容生成一个不超过 18 个中文字符的会话标题。只输出标题，不要解释。\n\n${messages
            .map(({ role, content }) => `${role === 'user' ? '用户' : 'AI'}：${content}`)
            .join('\n')}`,
        },
      ],
    }),
  })

  if (!response.ok) {
    return ''
  }

  const data = await response.json() as {
    choices?: Array<{
      message?: {
        content?: string
      }
    }>
  }

  return data.choices?.[0]?.message?.content?.trim().replace(/["“”]/g, '').slice(0, 24) ?? ''
}
