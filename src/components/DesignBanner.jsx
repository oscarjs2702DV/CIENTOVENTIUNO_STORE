import { ArrowRight } from 'lucide-react'
import { useUI } from '../store/uiStore'
import Reveal from './Reveal'

// Franja del inicio que lleva a "Diseña la tuya".
export default function DesignBanner() {
  const goDesign = useUI((s) => s.goDesign)
  return (
    <section id="disena" className="px-5 py-20 sm:px-8 md:py-24">
      <Reveal className="mx-auto grid max-w-7xl items-center gap-10 overflow-hidden rounded-3xl border border-grape/30 bg-ink bg-gradient-to-br from-plum/60 via-ink to-ink p-8 sm:p-12 md:grid-cols-[1fr_auto] md:gap-16">
        <div>
          <span className="font-script text-4xl text-lila md:text-5xl">Hazlo aquí</span>
          <h2 className="mt-2 font-display text-4xl uppercase tracking-widest2 text-white sm:text-5xl md:text-6xl">
            ¿Quieres diseñar tu propia prenda?
          </h2>
          <p className="mt-4 max-w-xl font-body text-chalk/80">
            Sube tu imagen, escoge camiseta, buso o hoodie, el color y dónde la quieres. Te mostramos al instante cómo queda de frente y de espaldas.
          </p>
          <button onClick={goDesign} className="btn-primary mt-8">
            Diseña la tuya <ArrowRight size={18} />
          </button>
        </div>
        <button onClick={goDesign} aria-label="Diseña la tuya" className="mx-auto flex gap-3">
          <img src="/disena/camiseta-negro-frente.webp" alt="" loading="lazy" className="w-28 -rotate-6 rounded-2xl ring-1 ring-white/10 transition-transform duration-500 hover:rotate-0 sm:w-36" />
          <img src="/disena/hoodie-lila-espalda.webp" alt="" loading="lazy" className="mt-8 w-28 rotate-6 rounded-2xl ring-1 ring-white/10 transition-transform duration-500 hover:rotate-0 sm:w-36" />
        </button>
      </Reveal>
    </section>
  )
}
