import { useEffect, useState } from 'react'
import { ArrowLeft, ChevronDown, Sparkles } from 'lucide-react'
import { listProducts } from '../lib/api'
import { HOME_TITLE } from '../lib/seo'
import { CATEGORIES, categoryPath, findCategory } from '../data/categorias'
import { useUI } from '../store/uiStore'
import { ProductCard } from './Collections'
import DesignBanner from './DesignBanner'
import Reveal from './Reveal'

// Enlace real a una página de prenda (Google lo sigue); el clic navega sin recargar.
export function CategoryLink({ cat, className, children }) {
  const goCategory = useUI((s) => s.goCategory)
  return (
    <a href={categoryPath(cat)} onClick={(e) => { e.preventDefault(); goCategory(cat.slug) }} className={className}>
      {children || cat.label}
    </a>
  )
}

// Página por tipo de prenda (/hoodies, /busos, /camisetas, /ropa-personalizada):
// texto con lo que la gente busca, las prendas y preguntas frecuentes.
export default function CategoryPage() {
  const slug = useUI((s) => s.category)
  const backToStore = useUI((s) => s.backToStore)
  const goDesign = useUI((s) => s.goDesign)
  const cat = findCategory(slug)
  const [products, setProducts] = useState(null)

  useEffect(() => {
    if (cat) document.title = cat.title
    return () => { document.title = HOME_TITLE }
  }, [cat])

  useEffect(() => {
    listProducts().then(setProducts).catch(() => setProducts([]))
  }, [])

  if (!cat) return null
  const list = (products || []).filter(cat.match)

  return (
    <>
      <section className="px-5 pb-16 pt-32 sm:px-8 md:pt-40">
        <div className="mx-auto max-w-7xl">
          <button
            onClick={backToStore}
            className="flex items-center gap-2 font-body text-sm text-chalk/60 transition-colors hover:text-grape"
          >
            <ArrowLeft size={16} /> Volver a la tienda
          </button>

          <Reveal className="mt-8 max-w-3xl">
            <span className="font-script text-4xl text-lila md:text-5xl">{cat.kicker}</span>
            <h1 className="section-title mt-2">{cat.h1}</h1>
            {cat.intro.map((p) => (
              <p key={p} className="mt-5 font-body text-lg leading-relaxed text-chalk/80">{p}</p>
            ))}
            {cat.design && (
              <button onClick={goDesign} className="btn-primary mt-8">
                <Sparkles size={18} /> Diseña la tuya en 3D
              </button>
            )}
          </Reveal>

          <nav aria-label="Tipos de prenda" className="mt-10 flex flex-wrap gap-2.5">
            {CATEGORIES.map((c) => (
              <CategoryLink
                key={c.slug}
                cat={c}
                className={`rounded-full px-4 py-2 font-body text-sm ring-1 transition-all duration-300 ${
                  c === cat
                    ? 'bg-grape text-white ring-grape'
                    : 'bg-[#171717] text-chalk/85 ring-white/10 hover:-translate-y-0.5 hover:bg-[#2b133b] hover:text-white hover:ring-grape/60'
                }`}
              />
            ))}
          </nav>

          <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {products === null
              ? [0, 1, 2].map((i) => <div key={i} className="aspect-[4/5] animate-pulse rounded-2xl bg-white/5" />)
              : list.map((p, i) => (
                <Reveal key={p.id} delay={(i % 4) * 110} className="flex">
                  <ProductCard product={p} />
                </Reveal>
              ))}
          </div>

          <div className="mt-20 max-w-3xl">
            <h2 className="font-display text-3xl uppercase tracking-widest2 text-white">Preguntas frecuentes</h2>
            <div className="mt-6 space-y-3">
              {cat.faq.map(([q, a]) => (
                <details key={q} className="group rounded-2xl bg-[#180c25] px-6 py-4 ring-1 ring-white/10 open:ring-grape/50">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-display text-lg uppercase tracking-widest2 text-white">
                    {q}
                    <ChevronDown size={20} className="flex-shrink-0 text-grape transition-transform duration-300 group-open:rotate-180" />
                  </summary>
                  <p className="mt-3 font-body leading-relaxed text-chalk/75">{a}</p>
                </details>
              ))}
            </div>
          </div>
        </div>
      </section>
      {!cat.design && <DesignBanner />}
    </>
  )
}
