import { useEffect, useState } from 'react'
export function Odometer({ value }: { value: number | string }) {
  const text = String(value)
  const [play, setPlay] = useState(false)
  useEffect(() => { setPlay(false); const id = requestAnimationFrame(() => setPlay(true)); return () => cancelAnimationFrame(id) }, [text])
  return <span className={`odometer ${play ? 'is-playing' : ''}`} aria-label={text}><span className="odometer-fallback">{text}</span><span className="odometer-motion" aria-hidden="true">{[...text].map((char, i) => /\d/.test(char) ? <span className="odometer-window" key={`${i}-${char}`}><span className="odometer-reel" style={{ transform: `translateY(-${play ? (Number(char) + 10 * (i + 1)) : 0}em)` }}>{Array.from({length: 10 * (i + 3)}, (_, n) => <span key={n}>{n % 10}</span>)}</span></span> : <span key={i}>{char}</span>)}</span></span>
}
