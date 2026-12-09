import { startSpeech } from '../../services/speech'
import { ListeningPanel } from '../voice/ListeningPanel'
import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { NavLink } from 'react-router-dom'
import { Mic, Plus } from 'lucide-react'
import { primaryNavItems, type NavItem } from './navItems'

interface BottomNavProps {
  /** 短按 ➕：文字录入 */
  onQuickEntry: () => void
  /** 长按 ➕ 松开：语音录入结束（cancelled 表示上滑取消） */
  onVoiceComplete: (durationSeconds: number, cancelled: boolean, text?: string, error?: string) => void
}

type Phase = 'idle' | 'pending' | 'recording'

function NavButton({ item }: { item: NavItem }) {
  const Icon = item.icon
  return (
    <NavLink
      to={item.to}
      end={item.end}
      className={({ isActive }) =>
        `flex flex-col items-center gap-0.5 rounded-xl py-1.5 text-[10px] font-medium transition-colors ${
          isActive ? 'text-brand-600' : 'text-ink-400'
        }`
      }
    >
      {({ isActive }) => (
        <>
          <span
            className={`flex h-7 w-10 items-center justify-center rounded-full transition-colors ${
              isActive ? 'bg-brand-100' : ''
            }`}
          >
            <Icon size={19} strokeWidth={isActive ? 2.4 : 1.9} />
          </span>
          {item.label}
        </>
      )}
    </NavLink>
  )
}

function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

export function BottomNav({ onQuickEntry, onVoiceComplete }: BottomNavProps) {
  const speech = useRef<ReturnType<typeof startSpeech> | null>(null)
  const [processing, setProcessing] = useState(false)
  const [phase, setPhase] = useState<Phase>('idle')
  const [seconds, setSeconds] = useState(0)
  const phaseRef = useRef<Phase>('idle')
  const startYRef = useRef(0)
  const longPressTimer = useRef<number | null>(null)
  const tickTimer = useRef<number | null>(null)
  const startedAtRef = useRef(0)

  useEffect(() => {
    phaseRef.current = phase
  }, [phase])

  useEffect(() => {
    return () => {
      speech.current?.cancel()
      if (longPressTimer.current !== null) window.clearTimeout(longPressTimer.current)
      if (tickTimer.current !== null) window.clearInterval(tickTimer.current)
    }
  }, [])

  const clearTimers = () => {
    if (longPressTimer.current !== null) {
      window.clearTimeout(longPressTimer.current)
      longPressTimer.current = null
    }
    if (tickTimer.current !== null) {
      window.clearInterval(tickTimer.current)
      tickTimer.current = null
    }
  }

  const reset = () => {
    clearTimers()
    setPhase('idle')
    phaseRef.current = 'idle'
    setSeconds(0)
  }

  const handleDown = (e: PointerEvent<HTMLButtonElement>) => {
    if (phaseRef.current !== 'idle' || processing) return
    try {
      e.currentTarget.setPointerCapture(e.pointerId)
    } catch {
      // 指针捕获不可用时仍可正常按下
    }
    startYRef.current = e.clientY
    setPhase('pending')
    phaseRef.current = 'pending'
    longPressTimer.current = window.setTimeout(() => {
      try { speech.current = startSpeech() } catch(error) { reset(); onVoiceComplete(0, false, '', error instanceof Error ? error.message : '无法启动语音识别'); return }
      setPhase('recording')
      phaseRef.current = 'recording'
      startedAtRef.current = Date.now()
      setSeconds(0)
      tickTimer.current = window.setInterval(() => {
        setSeconds(Math.floor((Date.now() - startedAtRef.current) / 1000))
      }, 200)
    }, 380)
  }

  const handleMove = (e: PointerEvent<HTMLButtonElement>) => {
    if (phaseRef.current !== 'recording') return
    if (startYRef.current - e.clientY > 72) {
      const sec = Math.floor((Date.now() - startedAtRef.current) / 1000)
      speech.current?.cancel(); speech.current=null
      reset()
      onVoiceComplete(sec, true)
    }
  }

  const handleUp = () => {
    if (phaseRef.current === 'pending') {
      reset()
      onQuickEntry()
      return
    }
    if (phaseRef.current === 'recording') {
      const sec = Math.floor((Date.now() - startedAtRef.current) / 1000)
      const session=speech.current; speech.current=null
      reset(); setProcessing(true)
      void session?.stop().then(text=>onVoiceComplete(sec,false,text)).catch(error=>onVoiceComplete(sec,false,'',error.message)).finally(()=>setProcessing(false))
    }
  }

  const handleCancel = () => {
    if (phaseRef.current === 'recording') {
      const sec = Math.floor((Date.now() - startedAtRef.current) / 1000)
      speech.current?.cancel(); speech.current=null
      reset()
      onVoiceComplete(sec, true)
    } else {
      reset()
    }
  }

  const isRecording = phase === 'recording'

  return (
    <nav className="safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-cream-200 bg-white/95 backdrop-blur-md lg:hidden">
      {isRecording && (
        <div className="pointer-events-none absolute inset-x-0 bottom-full mb-3 flex justify-center px-4">
          <ListeningPanel duration={formatDuration(seconds)} />
        </div>
      )}
      <div className="mx-auto grid max-w-md grid-cols-3 items-end px-6 pt-1.5">
        <NavButton item={primaryNavItems[0]} />

        <button
          type="button"
          disabled={processing}
          onPointerDown={handleDown}
          onPointerMove={handleMove}
          onPointerUp={handleUp}
          onPointerCancel={handleCancel}
          onContextMenu={(e) => e.preventDefault()}
          className={`relative flex touch-none select-none flex-col items-center justify-self-center text-[10px] font-medium transition-colors ${
            isRecording ? 'text-brand-600' : 'text-ink-400'
          }`}
          aria-label={isRecording ? '松开结束录音，上滑取消' : '点击文字录入，长按语音录入'}
        >
          <span
            className={`relative flex h-10 w-10 items-center justify-center rounded-full text-white shadow-lg ring-4 ring-white transition-all ${
              isRecording
                ? 'scale-110 bg-brand-500 shadow-brand-300'
                : 'bg-ink-800 active:scale-95'
            }`}
          >
            {isRecording && <span className="absolute inset-0 animate-pulseRing rounded-full bg-brand-400/50" />}
            {isRecording ? <Mic size={23} strokeWidth={2.4} className="relative" /> : <Plus size={24} strokeWidth={2.4} />}
          </span>

          {isRecording && <span className="leading-none">录音中</span>}
        </button>

        <NavButton item={primaryNavItems[1]} />
      </div>
    </nav>
  )
}
