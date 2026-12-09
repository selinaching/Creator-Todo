import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, Bot, Info, Send, Sparkles } from 'lucide-react'
import { VoiceRecorder } from '../../components/voice/VoiceRecorder'
import { parseUserIntent, voiceNotice } from '../../services/assistant'
import { uid } from '../../utils'

interface Message {
  id: string
  role: 'user' | 'assistant'
  text: string
  simulated?: boolean
}

const EXAMPLES = [
  '帮我新增一个 DJI 广告合作',
  '把 Sony 的初版交付改到 18 号',
  '查看我本周的所有 Deadline',
  '新增一个明天下午的拍摄任务',
]

export function AssistantPage() {
  const navigate = useNavigate()
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: '你好，我是 CreatorFlow 助手。当前版本只展示交互框架，尚未接入真实 AI 能力。你可以试试下面的示例，或直接用文字与我对话。',
      simulated: true,
    },
  ])
  const [input, setInput] = useState('')
  const [pending, setPending] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [messages, pending])

  const send = async (text: string) => {
    const value = text.trim()
    if (!value || pending) return
    setInput('')
    setMessages((prev) => [...prev, { id: uid(), role: 'user', text: value }])
    setPending(true)
    const reply = await parseUserIntent(value)
    setMessages((prev) => [
      ...prev,
      { id: uid(), role: 'assistant', text: reply.text, simulated: reply.simulated },
    ])
    setPending(false)
  }

  const handleVoiceEnd = (duration: number, cancelled: boolean) => {
    setMessages((prev) => [
      ...prev,
      {
        id: uid(),
        role: 'assistant',
        text: voiceNotice(duration, cancelled),
        simulated: true,
      },
    ])
  }

  return (
    <div className="flex min-h-[calc(100vh-13rem)] flex-col gap-4 lg:min-h-[calc(100vh-10rem)]">
      <button type="button" className="btn-ghost -ml-2 self-start" onClick={() => navigate('/profile')}>
        <ArrowLeft size={16} /> 返回我的
      </button>

      <section className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-ink-900">助手</h2>
          <p className="mt-1 text-sm text-ink-500">交互演示 · 尚未接入真实 AI</p>
        </div>
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
          <Bot size={21} />
        </div>
      </section>

      <div className="flex items-start gap-2 rounded-xl border border-amber-100 bg-amber-50 px-3.5 py-2.5 text-[11px] leading-relaxed text-amber-800">
        <Info size={14} className="mt-0.5 shrink-0" />
        <span>本阶段不会解析、创建或修改任何真实数据。所有助手回复均为模拟内容，仅用于演示交互流程。</span>
      </div>

      <div className="card flex min-h-[380px] flex-1 flex-col p-4">
        <div className="flex-1 space-y-3 overflow-y-auto">
          {messages.map((message) => (
            <div
              key={message.id}
              className={`flex gap-2 ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              {message.role === 'assistant' && (
                <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
                  <Bot size={15} />
                </div>
              )}
              <div
                className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                  message.role === 'user'
                    ? 'rounded-br-md bg-brand-600 text-white'
                    : 'rounded-bl-md bg-cream-100 text-ink-700'
                }`}
              >
                {message.text}
                {message.simulated && (
                  <span className="mt-1.5 block text-[10px] opacity-60">模拟回复 · 非真实 AI 结果</span>
                )}
              </div>
            </div>
          ))}
          {pending && (
            <div className="flex items-center gap-2 text-xs text-ink-400">
              <Sparkles size={14} className="animate-pulse" /> 正在生成模拟回复…
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {messages.length <= 2 && (
          <div className="mt-4 flex flex-wrap gap-2">
            {EXAMPLES.map((example) => (
              <button
                key={example}
                type="button"
                onClick={() => setInput(example)}
                className="rounded-full border border-cream-200 bg-white px-3 py-1.5 text-[11px] text-ink-600 hover:border-brand-300 hover:text-brand-600"
              >
                {example}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="card flex items-end gap-2 p-3">
        <VoiceRecorder variant="compact" onRecordingEnd={handleVoiceEnd} />
        <textarea
          className="field-input max-h-28 min-h-[44px] flex-1 resize-y"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault()
              void send(input)
            }
          }}
          placeholder="输入你想做的事…"
          rows={1}
        />
        <button
          type="button"
          className="btn-primary !px-3.5 !py-3"
          onClick={() => void send(input)}
          disabled={!input.trim() || pending}
          aria-label="发送"
        >
          <Send size={17} />
        </button>
      </div>
    </div>
  )
}
