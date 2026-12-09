import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { Mic, MicOff, X } from 'lucide-react'

type Phase = 'idle' | 'recording' | 'cancelled' | 'finished'

interface VoiceRecorderProps {
  variant?: 'hero' | 'compact'
  onRecordingEnd?: (durationSeconds: number, cancelled: boolean) => void
}

function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

/**
 * 仅实现录音交互状态，不接入真实语音识别。
 * 结束后明确提示能力未接入，不伪造识别结果。
 */
export function VoiceRecorder({ variant = 'hero', onRecordingEnd }: VoiceRecorderProps) {
  const [phase, setPhase] = useState<Phase>('idle')
  const [seconds, setSeconds] = useState(0)
  const [notice, setNotice] = useState<string | null>(null)
  const timerRef = useRef<number | null>(null)
  const startYRef = useRef(0)
  const phaseRef = useRef<Phase>('idle')
  const secondsRef = useRef(0)

  useEffect(() => {
    phaseRef.current = phase
  }, [phase])

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearInterval(timerRef.current)
    }
  }, [])

  const stopTimer = () => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current)
      timerRef.current = null
    }
  }

  const handleDown = (e: PointerEvent<HTMLButtonElement>) => {
    if (phaseRef.current === 'recording') return
    try {
      e.currentTarget.setPointerCapture(e.pointerId)
    } catch {
      // 部分浏览器不支持指针捕获时仍可正常使用
    }
    startYRef.current = e.clientY
    setSeconds(0)
    secondsRef.current = 0
    setNotice(null)
    setPhase('recording')
    phaseRef.current = 'recording'
    const startedAt = Date.now()
    stopTimer()
    timerRef.current = window.setInterval(() => {
      const value = Math.floor((Date.now() - startedAt) / 1000)
      secondsRef.current = value
      setSeconds(value)
    }, 200)
  }

  const handleMove = (e: PointerEvent<HTMLButtonElement>) => {
    if (phaseRef.current !== 'recording') return
    if (startYRef.current - e.clientY > 72) handleCancel()
  }

  const handleCancel = () => {
    stopTimer()
    setPhase('cancelled')
    phaseRef.current = 'cancelled'
    setNotice('已取消录音，未保存任何内容')
    onRecordingEnd?.(secondsRef.current, true)
    window.setTimeout(() => {
      setPhase('idle')
      phaseRef.current = 'idle'
      setNotice(null)
    }, 2200)
  }

  const handleUp = () => {
    if (phaseRef.current !== 'recording') return
    stopTimer()
    setPhase('finished')
    phaseRef.current = 'finished'
    setNotice(`录音 ${formatDuration(secondsRef.current)} 已结束 · 语音识别尚未接入，请使用文字输入`)
    onRecordingEnd?.(secondsRef.current, false)
    window.setTimeout(() => {
      setPhase('idle')
      phaseRef.current = 'idle'
      setNotice(null)
    }, 5000)
  }

  const isRecording = phase === 'recording'

  const noticeBar = notice && (
    <div className="mt-3 flex items-start gap-2 rounded-xl bg-amber-50 px-3 py-2.5 text-[11px] leading-relaxed text-amber-800">
      <MicOff size={14} className="mt-0.5 shrink-0" />
      <span className="flex-1">{notice}</span>
      <button type="button" onClick={() => setNotice(null)} aria-label="关闭提示">
        <X size={13} />
      </button>
    </div>
  )

  if (variant === 'compact') {
    return (
      <div className="relative">
        <button
          type="button"
          onPointerDown={handleDown}
          onPointerMove={handleMove}
          onPointerUp={handleUp}
          onPointerCancel={handleCancel}
          className={`relative flex h-11 w-11 shrink-0 touch-none select-none items-center justify-center rounded-xl transition-colors ${
            isRecording
              ? 'bg-rose-500 text-white'
              : phase === 'cancelled'
                ? 'bg-cream-200 text-ink-500'
                : 'bg-brand-50 text-brand-600 hover:bg-brand-100'
          }`}
          aria-label={isRecording ? '松开结束录音，上滑取消' : '按住说话'}
        >
          {isRecording && <span className="absolute inset-0 animate-pulseRing rounded-xl bg-rose-400/50" />}
          <Mic size={19} className="relative" />
        </button>
        {isRecording && (
          <span className="absolute -top-7 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-lg bg-ink-900 px-2 py-1 text-[10px] font-medium text-white">
            {formatDuration(seconds)} · 上滑取消
          </span>
        )}
        {noticeBar && <div className="absolute bottom-full right-0 z-20 w-64">{noticeBar}</div>}
      </div>
    )
  }

  return (
    <div
      className={`card overflow-hidden p-5 transition-colors ${
        isRecording ? 'border-rose-200 bg-rose-50/40' : 'border-brand-100 bg-gradient-to-b from-brand-50/60 to-white'
      }`}
    >
      <div className="flex flex-col items-center text-center">
        <div className="relative flex h-20 w-20 items-center justify-center">
          {isRecording && (
            <>
              <span className="absolute inset-1 animate-pulseRing rounded-full bg-rose-400/40" />
              <span
                className="absolute inset-1 animate-pulseRing rounded-full bg-rose-400/30"
                style={{ animationDelay: '0.5s' }}
              />
            </>
          )}
          <button
            type="button"
            onPointerDown={handleDown}
            onPointerMove={handleMove}
            onPointerUp={handleUp}
            onPointerCancel={handleCancel}
            className={`relative flex h-16 w-16 touch-none select-none items-center justify-center rounded-full text-white shadow-lg transition-all active:scale-95 ${
              isRecording
                ? 'bg-rose-500 shadow-rose-200'
                : phase === 'cancelled'
                  ? 'bg-ink-400'
                  : 'bg-brand-600 shadow-brand-200'
            }`}
            aria-label={isRecording ? '松开结束录音，上滑取消' : '按住说话，松开结束'}
          >
            {isRecording ? <MicOff size={26} /> : <Mic size={26} />}
          </button>
        </div>

        {isRecording ? (
          <>
            <p className="mt-3 font-mono text-lg font-semibold tabular-nums text-rose-600">
              {formatDuration(seconds)}
            </p>
            <p className="mt-0.5 text-xs text-rose-500">松开结束 · 上滑取消</p>
          </>
        ) : (
          <>
            <p className="mt-3 text-sm font-semibold text-ink-800">按住说话，松开结束</p>
            <p className="mt-1 text-xs text-ink-400">快速录入一条合作需求</p>
          </>
        )}
      </div>
      {noticeBar}
    </div>
  )
}
