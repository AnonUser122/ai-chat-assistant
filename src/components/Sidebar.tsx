import { useMemo, useState } from 'react'
import type { Conversation } from '../types'
import { exportConversation } from '../utils/storage'

interface SidebarProps {
  conversations: Conversation[]
  currentConversationId: string | null
  onSelectConversation: (id: string) => void
  onNewConversation: () => void
  onDeleteConversation: (id: string) => void
  onRenameConversation: (id: string, newTitle: string) => void
}

type ConversationGroup = {
  title: string
  conversations: Conversation[]
}

function startOfDay(time: number) {
  const date = new Date(time)
  date.setHours(0, 0, 0, 0)
  return date.getTime()
}

function groupConversations(conversations: Conversation[]): ConversationGroup[] {
  const today = startOfDay(Date.now())
  const day = 24 * 60 * 60 * 1000
  const groups: ConversationGroup[] = [
    { title: '今天', conversations: [] },
    { title: '昨天', conversations: [] },
    { title: '过去 3 天', conversations: [] },
    { title: '过去 7 天', conversations: [] },
    { title: '更早', conversations: [] },
  ]

  conversations
    .filter((conversation) => conversation.messages.length > 0)
    .sort((a, b) => b.updatedAt - a.updatedAt)
    .forEach((conversation) => {
      const diffDays = Math.floor((today - startOfDay(conversation.updatedAt)) / day)

      if (diffDays <= 0) {
        groups[0].conversations.push(conversation)
      } else if (diffDays === 1) {
        groups[1].conversations.push(conversation)
      } else if (diffDays <= 3) {
        groups[2].conversations.push(conversation)
      } else if (diffDays <= 7) {
        groups[3].conversations.push(conversation)
      } else {
        groups[4].conversations.push(conversation)
      }
    })

  return groups.filter((group) => group.conversations.length > 0)
}

export function Sidebar({
  conversations,
  currentConversationId,
  onSelectConversation,
  onNewConversation,
  onDeleteConversation,
  onRenameConversation,
}: SidebarProps) {
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editTitle, setEditTitle] = useState('')
  const groupedConversations = useMemo(() => groupConversations(conversations), [conversations])

  const handleStartEdit = (conv: Conversation) => {
    setEditingId(conv.id)
    setEditTitle(conv.title)
  }

  const handleSaveEdit = (id: string) => {
    if (editTitle.trim()) {
      onRenameConversation(id, editTitle.trim())
    }
    setEditingId(null)
  }

  const handleExport = (conv: Conversation) => {
    exportConversation(conv)
  }

  return (
    <aside className="flex h-screen w-72 flex-col border-r border-gray-200 bg-gray-50 text-gray-900 dark:border-gray-800 dark:bg-gray-950 dark:text-gray-100">
      <div className="p-3">
        <button
          onClick={onNewConversation}
          className="flex w-full items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2 text-left text-sm font-medium shadow-sm transition hover:bg-gray-100 dark:border-gray-800 dark:bg-gray-900 dark:hover:bg-gray-800"
        >
          <span className="text-lg leading-none">＋</span>
          新建对话
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-3 pb-4">
        {groupedConversations.length === 0 ? (
          <div className="mt-10 text-center text-sm text-gray-400">
            发送第一条消息后，会话会自动出现在这里
          </div>
        ) : (
          groupedConversations.map((group) => (
            <section key={group.title} className="mb-5">
              <h2 className="mb-2 px-1 text-xs font-medium text-gray-400 dark:text-gray-500">
                {group.title}
              </h2>

              <div className="space-y-1">
                {group.conversations.map((conv) => {
                  const isActive = conv.id === currentConversationId

                  return (
                    <div
                      key={conv.id}
                      className={`group rounded-lg transition ${
                        isActive
                          ? 'bg-gray-200 dark:bg-gray-800'
                          : 'hover:bg-gray-100 dark:hover:bg-gray-900'
                      }`}
                    >
                      {editingId === conv.id ? (
                        <div className="p-2">
                          <input
                            type="text"
                            value={editTitle}
                            onChange={(e) => setEditTitle(e.target.value)}
                            onBlur={() => handleSaveEdit(conv.id)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') handleSaveEdit(conv.id)
                              if (e.key === 'Escape') setEditingId(null)
                            }}
                            className="w-full rounded-md border border-gray-300 bg-white px-2 py-1 text-sm outline-none focus:border-gray-500 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
                            autoFocus
                          />
                        </div>
                      ) : (
                        <button
                          onClick={() => onSelectConversation(conv.id)}
                          className="flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left"
                        >
                          <span className="min-w-0 flex-1 truncate text-sm leading-6">
                            {conv.title}
                          </span>

                          <span className="flex shrink-0 items-center gap-0.5 opacity-0 transition group-hover:opacity-100">
                            <span
                              role="button"
                              tabIndex={0}
                              onClick={(e) => {
                                e.stopPropagation()
                                handleStartEdit(conv)
                              }}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  e.stopPropagation()
                                  handleStartEdit(conv)
                                }
                              }}
                              className="rounded p-1 text-xs hover:bg-gray-200 dark:hover:bg-gray-700"
                              title="重命名"
                            >
                              ✎
                            </span>
                            <span
                              role="button"
                              tabIndex={0}
                              onClick={(e) => {
                                e.stopPropagation()
                                handleExport(conv)
                              }}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  e.stopPropagation()
                                  handleExport(conv)
                                }
                              }}
                              className="rounded p-1 text-xs hover:bg-gray-200 dark:hover:bg-gray-700"
                              title="导出"
                            >
                              ⤓
                            </span>
                            <span
                              role="button"
                              tabIndex={0}
                              onClick={(e) => {
                                e.stopPropagation()
                                if (confirm('确定删除这个对话吗？')) {
                                  onDeleteConversation(conv.id)
                                }
                              }}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  e.stopPropagation()
                                  if (confirm('确定删除这个对话吗？')) {
                                    onDeleteConversation(conv.id)
                                  }
                                }
                              }}
                              className="rounded p-1 text-xs hover:bg-red-100 dark:hover:bg-red-950"
                              title="删除"
                            >
                              ×
                            </span>
                          </span>
                        </button>
                      )}
                    </div>
                  )
                })}
              </div>
            </section>
          ))
        )}
      </div>
    </aside>
  )
}
