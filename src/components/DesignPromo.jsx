import { useEffect, useState } from 'react'
import { ArrowRight, Sparkles, X } from 'lucide-react'
import { useUI } from '../store/uiStore'

// Mensaje flotante que invita a "Diseña la tuya". Sale unos segundos después de
// entrar al inicio o a un producto. Si el cliente lo cierra no vuelve a salir en
// 3 días; si entra a diseñar, en 30 días.
const KEY = 'c121-aviso-disena'
const DELAY = 6000
const DAY = 24 * 60 * 60 * 1000

function hiddenUntil() {
  try { return Number(localStorage.getItem(KEY)) || 0 } catch { return 0 }
}
function hideFor(days) {
  try { localStorage.setItem(KEY, String(Date.now() + days * DAY)) } catch { /* nada */ }
}

export default function DesignPromo() {
  const view = useUI((s) => s.view)
  const goDesign = useUI((s) => s.goDesign)
  const [open, setOpen] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const allowed = view === 'store' || view === 'product'

  useEffect(() => {
    if (!allowed) { setOpen(false); return undefined }
    if (open || hiddenUntil() > Date.now()) return undefined
    const t = setTimeout(() => { if (hiddenUntil() <= Date.now()) setOpen(true) }, DELAY)
    return () => clearTimeout(t)
  }, [allowed]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!open || !allowed) return null

  const close = (days) => {
    hideFor(days)
    setLeaving(true)
    setTimeout(() => { setOpen(false); setLeaving(false) }, 250)
  }
  const go = () => {
    close(30)
    goDesign()
  }

  return (
    <div
      role="dialog"
      aria-label="Diseña tu propia camiseta"
      className={`fixed inset-x-3 bottom-3 z-40 transition-all duration-300 sm:inset-x-auto sm:bottom-6 sm:left-6 sm:w-[22rem] ${leaving ? 'translate-y-6 opacity-0' : 'animate-promoIn'}`}
    >
      <div className="relative overflow-hidden rounded-3xl border border-grape/50 bg-gradient-to-br from-plum via-ink to-ink p-5 shadow-[0_10px_40px_rgba(138,43,226,0.45)]">
        <span className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-grape/30 blur-2xl" />
        <button
          type="button"
          onClick={() => close(3)}
          aria-label="Cerrar"
          className="absolute right-2 top-2 rounded-full p-1.5 text-chalk/60 transition-colors hover:bg-white/10 hover:text-white"
        >
          <X size={18} />
        </button>

        <div className="flex gap-4">
          <button type="button" onClick={go} aria-label="Ir a Diseña la tuya" className="flex w-16 flex-shrink-0 items-center justify-center">
            <img
              src="/assets/logo-cv.png"
              alt=""
              className="w-16 animate-floaty [filter:brightness(1.45)_saturate(1.1)_drop-shadow(0_0_12px_rgba(185,164,214,0.7))]"
            />
          </button>
          <div className="pr-4">
            <p className="flex items-center gap-1.5 font-body text-xs font-semibold uppercase tracking-wider text-grape">
              <Sparkles size={14} /> Nuevo · en 3D
            </p>
            <p className="mt-1 font-display text-2xl uppercase leading-tight tracking-widest2 text-white">Crea tu propia camiseta</p>
            <p className="mt-1.5 font-body text-sm leading-snug text-chalk/80">
              Sube tu diseño, escoge el color y gírala en 3D antes de pedirla.
            </p>
          </div>
        </div>

        <div className="mt-4 flex items-center gap-3">
          <button type="button" onClick={go} className="btn-primary flex-1 !py-2.5">
            Diseñar la mía <ArrowRight size={18} />
          </button>
          <button type="button" onClick={() => close(3)} className="px-2 font-body text-sm text-chalk/60 transition-colors hover:text-white">
            Ahora no
          </button>
        </div>
      </div>
    </div>
  )
}
