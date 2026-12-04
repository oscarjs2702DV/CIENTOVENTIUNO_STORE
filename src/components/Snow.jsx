import { useEffect, useRef } from 'react'

// Copitos de nieve que caen DETRÁS del contenido: un <canvas> fijo con z-index negativo,
// así solo se ven en el fondo negro (las secciones y tarjetas son opacas). No recibe clics. Al entrar cae una nevada más tupida que se calma en unos segundos.
// Se apaga si el sistema pide menos movimiento y se pausa con la pestaña oculta.
// Con className se puede poner encima de algo (ej. la foto del inicio) en vez de detrás.
export default function Snow({ className = 'fixed inset-0 -z-10' }) {
  const ref = useRef(null)

  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
    const canvas = ref.current
    const ctx = canvas.getContext('2d')
    let w = 0, h = 0, dpr = 1, raf = 0, last = 0
    const start = performance.now()
    const flakes = []

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      w = canvas.clientWidth || window.innerWidth
      h = canvas.clientHeight || window.innerHeight
      canvas.width = w * dpr
      canvas.height = h * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    const make = (top) => ({
      x: Math.random() * w,
      y: top ? -10 - Math.random() * h * 0.3 : Math.random() * h,
      r: 1 + Math.random() * 2.6,
      vy: 25 + Math.random() * 45,          // px por segundo
      sway: 10 + Math.random() * 25,
      phase: Math.random() * Math.PI * 2,
      a: 0.45 + Math.random() * 0.5,
    })

    resize()
    const base = w < 640 ? 45 : 90           // nevada tranquila
    const burst = w < 640 ? 70 : 140         // extra al entrar
    for (let i = 0; i < base + burst; i++) flakes.push(make(true))

    const frame = (t) => {
      const dt = Math.min((t - (last || t)) / 1000, 0.05)
      last = t
      const calm = t - start > 7000
      ctx.clearRect(0, 0, w, h)
      ctx.fillStyle = '#fff'
      for (let i = flakes.length - 1; i >= 0; i--) {
        const f = flakes[i]
        f.y += f.vy * dt
        f.phase += dt * 1.2
        const x = f.x + Math.sin(f.phase) * f.sway
        if (f.y > h + 10) {
          // Pasada la nevada inicial, quedan solo los copos de la nevada tranquila.
          if (calm && flakes.length > base) { flakes.splice(i, 1); continue }
          Object.assign(f, make(true), { y: -10 })
        }
        ctx.globalAlpha = f.a
        ctx.beginPath()
        ctx.arc(x, f.y, f.r, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.globalAlpha = 1
      raf = requestAnimationFrame(frame)
    }

    const onVisible = () => {
      cancelAnimationFrame(raf)
      if (!document.hidden) { last = 0; raf = requestAnimationFrame(frame) }
    }

    raf = requestAnimationFrame(frame)
    window.addEventListener('resize', resize)
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [])

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      className={`pointer-events-none h-full w-full ${className}`}
    />
  )
}
