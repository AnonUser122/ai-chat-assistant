import { useEffect, useState } from 'react'
import type { Conversation, Message } from '../types'
import { streamChatCompletion, generateChatTitle } from '../api'
import { MessageList } from './MessageList'
import { ChatInput } from './ChatInput'
import { Sidebar } from './Sidebar'
import { ThemeToggle } from './ThemeToggle'
import {
  loadConversations,
  saveConversations,
  loadCurrentConversationId,
  saveCurrentConversationId,
  createNewConversation,
  exportConversation,
} from '../utils/storage'

type InitialChatState = {
  conversations: Conversation[]
  currentConversationId: string
}

function loadInitialChatState(): InitialChatState {
  const loadedConversations = loadConversations()

  if (loadedConversations.length === 0) {
    const newConversation = createNewConversation()
    saveConversations([newConversation])
    saveCurrentConversationId(newConversation.id)

    return {
      conversations: [newConversation],
      currentConversationId: newConversation.id,
    }
  }

  const savedId = loadCurrentConversationId()
  const currentConversationId = savedId && loadedConversations.some(conv => conv.id === savedId)
    ? savedId
    : loadedConversations[0].id

  saveCurrentConversationId(currentConversationId)

  return {
    conversations: loadedConversations,
    currentConversationId,
  }
}

export function ChatInterface() {
  const [initialChatState] = useState(loadInitialChatState)
  const [conversations, setConversations] = useState<Conversation[]>(initialChatState.conversations)
  const [currentConversationId, setCurrentConversationId] = useState<string>(initialChatState.currentConversationId)
  const [isLoading, setIsLoading] = useState(false)
  const [currentAssistantMessage, setCurrentAssistantMessage] = useState('')

  const currentConversation = conversations.find(c => c.id === currentConversationId)
  const messages = currentConversation?.messages || []

  useEffect(() => {
    saveConversations(conversations)
  }, [conversations])

  function updateCurrentConversation(updater: (conv: Conversation) => Conversation) {
    setConversations(prev =>
      prev.map(conv =>
        conv.id === currentConversationId ? updater(conv) : conv
      )
    )
  }

  async function handleSend(content: string) {
    if (!currentConversationId) return

    const conversationBeforeSend = conversations.find(conv => conv.id === currentConversationId)
    const currentMessages = conversationBeforeSend?.messages || []
    const isFirstMessage = currentMessages.length === 0

    const userMessage: Message = {
      id: `user-${Date.now()}`,
      role: 'user',
      content,
      timestamp: Date.now(),
    }

    updateCurrentConversation(conv => ({
      ...conv,
      messages: [...conv.messages, userMessage],
      updatedAt: Date.now(),
    }))

    setIsLoading(true)
    setCurrentAssistantMessage('')

    const assistantMessageId = `assistant-${Date.now()}`

    try {
      let accumulatedContent = ''

      await streamChatCompletion([...currentMessages, userMessage], {
        onDelta: (delta) => {
          accumulatedContent += delta
          setCurrentAssistantMessage(accumulatedContent)
        },
        onComplete: (fullContent) => {
          const assistantMessage: Message = {
            id: assistantMessageId,
            role: 'assistant',
            content: fullContent,
            timestamp: Date.now(),
          }

          const completedMessages = [...currentMessages, userMessage, assistantMessage]

          updateCurrentConversation(conv => ({
            ...conv,
            messages: [...conv.messages, assistantMessage],
            updatedAt: Date.now(),
          }))

          if (isFirstMessage) {
            void generateChatTitle(completedMessages).then((title) => {
              if (!title) return

              setConversations(prev =>
                prev.map(conv =>
                  conv.id === currentConversationId
                    ? { ...conv, title, updatedAt: Date.now() }
                    : conv
                )
              )
            })
          }

          setCurrentAssistantMessage('')
          setIsLoading(false)
        },
      })
    } catch (error) {
      console.error('发送消息失败:', error)

      let errorMessage = '发生了一个错误'

      if (error instanceof Error) {
        if (error.message.includes('API Key')) {
          errorMessage = '❌ API Key 未配置或无效。请检查服务端环境变量 QWEN_API_KEY。'
        } else if (error.message.includes('401') || error.message.includes('Unauthorized')) {
          errorMessage = '❌ API Key 认证失败。请检查您的 API Key 是否正确。'
        } else if (error.message.includes('429') || error.message.includes('Rate limit')) {
          errorMessage = '❌ 请求过于频繁，请稍后再试。'
        } else if (error.message.includes('Network') || error.message.includes('fetch')) {
          errorMessage = '❌ 网络连接失败。请检查您的网络设置。'
        } else if (error.message.includes('timeout')) {
          errorMessage = '❌ 请求超时。请稍后再试。'
        } else {
          errorMessage = `❌ 错误：${error.message}`
        }
      }

      const errorMsg: Message = {
        id: assistantMessageId,
        role: 'assistant',
        content: errorMessage,
        timestamp: Date.now(),
      }

      updateCurrentConversation(conv => ({
        ...conv,
        messages: [...conv.messages, errorMsg],
        updatedAt: Date.now(),
      }))

      setCurrentAssistantMessage('')
      setIsLoading(false)
    }
  }

  function handleNewConversation() {
    const newConv = createNewConversation()
    setConversations(prev => [newConv, ...prev])
    setCurrentConversationId(newConv.id)
    saveCurrentConversationId(newConv.id)
  }

  function handleSelectConversation(id: string) {
    setCurrentConversationId(id)
    saveCurrentConversationId(id)
  }

  function handleDeleteConversation(id: string) {
    setConversations(prev => {
      const newConversations = prev.filter(c => c.id !== id)

      if (newConversations.length === 0) {
        const newConv = createNewConversation()
        setCurrentConversationId(newConv.id)
        saveCurrentConversationId(newConv.id)
        return [newConv]
      }

      if (id === currentConversationId) {
        setCurrentConversationId(newConversations[0].id)
        saveCurrentConversationId(newConversations[0].id)
      }

      return newConversations
    })
  }

  function handleRenameConversation(id: string, newTitle: string) {
    setConversations(prev =>
      prev.map(conv => conv.id === id ? { ...conv, title: newTitle } : conv)
    )
  }

  function handleExportCurrentConversation() {
    if (currentConversation) {
      exportConversation(currentConversation)
    }
  }

  const displayMessages = currentAssistantMessage
    ? [
        ...messages,
        {
          id: 'temp-assistant',
          role: 'assistant' as const,
          content: currentAssistantMessage,
          timestamp: 0,
        },
      ]
    : messages

  return (
    <div className="flex h-screen bg-white dark:bg-gray-900">
      <Sidebar
        conversations={conversations}
        currentConversationId={currentConversationId}
        onSelectConversation={handleSelectConversation}
        onNewConversation={handleNewConversation}
        onDeleteConversation={handleDeleteConversation}
        onRenameConversation={handleRenameConversation}
      />

      <div className="flex flex-col flex-1">
        <header className="border-b border-gray-200 dark:border-gray-700 p-4 bg-white dark:bg-gray-900 flex items-center justify-between">
          <h1 className="text-xl font-semibold text-gray-900 dark:text-gray-100">
            {currentConversation?.title || 'AI 聊天助手'}
          </h1>
          <div className="flex items-center space-x-2">
            <button
              onClick={handleExportCurrentConversation}
              className="px-3 py-1 text-sm rounded-lg bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors"
              title="导出当前对话"
            >
              导出
            </button>
            <ThemeToggle />
          </div>
        </header>

        <MessageList messages={displayMessages} isLoading={isLoading} />

        <ChatInput onSend={handleSend} disabled={isLoading} />
      </div>
    </div>
  )
}
