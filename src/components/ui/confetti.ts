export function confettiBurst(element: HTMLElement) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
  if (document.querySelectorAll('.confetti-layer i').length >= 264) return
  const rect = element.getBoundingClientRect(), layer = document.createElement('div')
  layer.className = 'confetti-layer'; layer.setAttribute('aria-hidden', 'true'); document.body.append(layer)
  const duration = 1.6, speed = 700, colors = ['#E2928E','#839E7E','#DED0C6','#edc782']
  try {
    for (let i = 0; i < (innerWidth < 600 ? 18 : 36); i++) {
      const piece = document.createElement('i'), angle = (-90 + (Math.random() - .5) * 70) * Math.PI / 180
      const vx = Math.cos(angle) * speed * (.6 + Math.random() * .4), vy = Math.sin(angle) * speed
      const gravity = 2 * (260 - vy * duration) / (duration * duration)
      piece.style.cssText = `position:absolute;left:${rect.left + rect.width / 2}px;top:${rect.top + rect.height / 2}px;width:6px;height:9px;background:${colors[i % colors.length]};border-radius:2px`
      layer.append(piece)
      piece.animate(Array.from({length: 41}, (_, n) => { const t = n / 40 * duration; return { offset:n / 40, transform:`translate(${vx*t}px,${vy*t+.5*gravity*t*t}px) rotate(${t* (i%2 ? 600:-600)}deg)`, opacity:n <= 28 ? 1 : (40-n)/12 } }), {duration:1600,easing:'linear',fill:'forwards'})
    }
  } finally { setTimeout(() => layer.remove(), 1650) }
}
