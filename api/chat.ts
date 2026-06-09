import type { VercelRequest, VercelResponse } from '@vercel/node'

const QWEN_API_URL = process.env.QWEN_API_URL ?? 'https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions'
const QWEN_API_KEY = process.env.QWEN_API_KEY
const QWEN_MODEL = process.env.QWEN_MODEL ?? 'qwen-plus'

type ChatMessage = {
  role: 'user' | 'assistant' | 'system'
  content: string
}

type ChatRequestBody = {
  messages?: ChatMessage[]
  stream?: boolean
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    return res.status(405).json({ error: 'Method Not Allowed' })
  }

  if (!QWEN_API_KEY) {
    return res.status(500).json({ error: '服务端缺少 QWEN_API_KEY 环境变量。' })
  }

  const { messages, stream = true } = req.body as ChatRequestBody

  if (!Array.isArray(messages) || messages.length === 0) {
    return res.status(400).json({ error: 'messages 必须是非空数组。' })
  }

  const upstreamResponse = await fetch(QWEN_API_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${QWEN_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: QWEN_MODEL,
      stream,
      messages,
    }),
  })

  if (!upstreamResponse.ok) {
    const errorText = await upstreamResponse.text().catch(() => '')
    return res.status(upstreamResponse.status).send(errorText || '千问 API 请求失败。')
  }

  if (!stream) {
    const data = await upstreamResponse.json()
    return res.status(200).json(data)
  }

  if (!upstreamResponse.body) {
    return res.status(502).json({ error: '上游接口未返回可读取的数据流。' })
  }

  res.writeHead(200, {
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
  })

  const reader = upstreamResponse.body.getReader()

  try {
    while (true) {
      const { done, value } = await reader.read()

      if (done) {
        break
      }

      res.write(Buffer.from(value))
    }
  } finally {
    res.end()
  }
}
