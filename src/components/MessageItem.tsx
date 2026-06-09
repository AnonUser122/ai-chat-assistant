import { useState } from 'react'
import ReactMarkdown from 'react-markdown'
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter'
import { oneDark } from 'react-syntax-highlighter/dist/esm/styles/prism'
import type { Message } from '../types'

interface MessageItemProps {
  message: Message
}

export function MessageItem({ message }: MessageItemProps) {
  const isUser = message.role === 'user'
  const [copied, setCopied] = useState(false)

  const handleCopy = () => {
    navigator.clipboard.writeText(message.content)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className={`flex mb-4 ${isUser ? 'justify-end' : 'justify-start'} group`}>
      <div
        className={`max-w-[70%] rounded-2xl px-4 py-2 ${
          isUser
            ? 'bg-blue-500 text-white'
            : 'bg-gray-100 text-gray-900 dark:bg-gray-800 dark:text-gray-100'
        }`}
      >
        <div className="prose prose-sm max-w-none dark:prose-invert text-left [&>*:first-child]:mt-0 [&>*:last-child]:mb-0">
          <ReactMarkdown
            components={{
              code(props) {
                const { children, className, ...rest } = props
                const match = /language-(\w+)/.exec(className || '')
                const isInline = !match

                if (isInline) {
                  return (
                    <code
                      className={`${
                        isUser
                          ? 'bg-blue-600 text-white'
                          : 'bg-gray-200 text-gray-900 dark:bg-gray-700 dark:text-gray-100'
                      } rounded px-1 py-0.5 text-sm font-mono`}
                      {...rest}
                    >
                      {children}
                    </code>
                  )
                }

                return (
                  <div className="relative group/code my-2">
                    <button
                      onClick={() => {
                        navigator.clipboard.writeText(String(children).replace(/\n$/, ''))
                        setCopied(true)
                        setTimeout(() => setCopied(false), 2000)
                      }}
                      className="absolute top-2 right-2 px-2 py-1 text-xs bg-gray-700 text-white rounded opacity-0 group-hover/code:opacity-100 transition-opacity hover:bg-gray-600"
                    >
                      {copied ? '已复制' : '复制'}
                    </button>
                    <SyntaxHighlighter
                      style={oneDark}
                      language={match[1]}
                      PreTag="div"
                      className="!bg-gray-900 !rounded-lg"
                    >
                      {String(children).replace(/\n$/, '')}
                    </SyntaxHighlighter>
                  </div>
                )
              },
              p({ children }) {
                return <p className="mb-2 last:mb-0 text-left">{children}</p>
              },
              ul({ children }) {
                return <ul className="list-disc list-inside mb-2 text-left">{children}</ul>
              },
              ol({ children }) {
                return <ol className="list-decimal list-inside mb-2 text-left">{children}</ol>
              },
              li({ children }) {
                return <li className="mb-1">{children}</li>
              },
            }}
          >
            {message.content}
          </ReactMarkdown>
        </div>
      </div>

      {!isUser && (
        <button
          onClick={handleCopy}
          className="ml-2 px-2 py-1 rounded text-sm bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 opacity-0 group-hover:opacity-100 transition-opacity hover:bg-gray-300 dark:hover:bg-gray-600"
          title="复制消息"
        >
          {copied ? '✓' : '📋'}
        </button>
      )}
    </div>
  )
}
