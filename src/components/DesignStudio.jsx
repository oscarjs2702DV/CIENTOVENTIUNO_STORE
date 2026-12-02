import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeft, Check, Download, ImagePlus, Loader2, Maximize2, MessageCircle, ShoppingBag, Truck } from 'lucide-react'
import { listProducts, uploadDesign } from '../lib/api'
import { formatCOP } from '../data/products'
import {
  DESIGN_BASE, GARMENTS, MODELS_3D, PHOTO_H, PHOTO_W, ZONES, basePhoto, colorKey, designPrice, zoneLabels,
} from '../data/disena'
import { prepareDesign, renderSide, sideBySide, toBlob } from '../lib/mockup'
import { useCart } from '../store/cartStore'
import { useCustomer } from '../store/customerStore'
import { useToast } from '../store/toastStore'
import { useUI } from '../store/uiStore'
import { HOME_TITLE } from '../lib/seo'
import Lightbox from './Lightbox'

// El visor 3D (three.js) se descarga solo cuando se usa.
const Garment3D = lazy(() => import('./Garment3D'))
const can3D = (() => {
  try {
    const c = document.createElement('canvas')
    return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')))
  } catch {
    return false
  }
})()

const WHATSAPP = '573026925030'
const MAX_FILE = 10 * 1024 * 1024
const TYPES = ['image/png', 'image/jpeg', 'image/webp']

const title = 'font-display text-xl uppercase tracking-widest2 text-white'
const VIEW_H = 'h-[44vh] min-h-[300px] lg:h-[calc(100vh-9rem)] lg:min-h-[480px]'

// Tarjeta de cada paso: entra con animación y el número se vuelve un chulo cuando está listo.
function Step({ n, label, done, aside, delay = 0, children }) {
  return (
    <div
      className="animate-promoIn rounded-2xl border border-white/10 bg-white/[0.03] p-5 shadow-[0_10px_30px_rgba(0,0,0,0.25)]"
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="mb-4 flex items-center gap-3">
        <span
          className={`flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full font-display text-lg text-white transition-all duration-300 ${
            done ? 'bg-emerald-500 shadow-[0_0_14px_rgba(16,185,129,0.5)]' : 'bg-gradient-to-br from-grape to-plum shadow-[0_0_14px_rgba(138,43,226,0.5)]'
          }`}
        >
          {done ? <Check size={18} strokeWidth={3} /> : n}
        </span>
        <h2 className={title}>{label}</h2>
        {aside && <span className="ml-auto">{aside}</span>}
      </div>
      {children}
    </div>
  )
}

// Dibujo pequeño de la prenda con la zona marcada.
const SHAPES = {
  corta: 'M14 4 L8 6 L2 13 L7 17.5 L10 15 L10 36 L30 36 L30 15 L33 17.5 L38 13 L32 6 L26 4 Q20 8.5 14 4 Z',
  larga: 'M14 4 L8 6 L4.5 12 L1.5 34 L6.5 35 L9.5 17 L10 36 L30 36 L30.5 17 L33.5 35 L38.5 34 L35.5 12 L32 6 L26 4 Q20 8.5 14 4 Z',
}
const MARKS = {
  centro: () => <rect x="14" y="12.5" width="12" height="10" rx="1" />,
  corazon: () => <rect x="23" y="10.5" width="4.5" height="4.5" rx="0.8" />,
  manga: (long) => (long ? <circle cx="35.4" cy="19" r="2.3" /> : <circle cx="34.5" cy="12.5" r="2.3" />),
  abajo: () => <rect x="12" y="29" width="4.5" height="4.5" rx="0.8" />,
  espalda: () => <rect x="13" y="11" width="14" height="15" rx="1" />,
}
function ZoneIcon({ garment, id, on }) {
  const long = garment !== 'camiseta'
  let d = SHAPES[long ? 'larga' : 'corta']
  if (id === 'espalda') d = d.replace('Q20 8.5 14 4', 'Q20 6 14 4')
  return (
    <svg viewBox="0 0 40 40" aria-hidden="true" className="h-11 w-11 flex-shrink-0">
      <path d={d} className={`transition-colors duration-300 ${on ? 'fill-white/30 stroke-white/70' : 'fill-white/10 stroke-white/30'}`} strokeWidth="1" strokeLinejoin="round" />
      <g className={`transition-colors duration-300 ${on ? 'animate-pulse fill-grape' : 'fill-grape/50'}`}>{MARKS[id](long)}</g>
    </svg>
  )
}

export default function DesignStudio() {
  const goBack = useUI((s) => s.goBack)
  const goLogin = useUI((s) => s.goLogin)
  const customer = useCustomer((s) => s.user)
  const addCustom = useCart((s) => s.addCustom)
  const openCart = useCart((s) => s.open)
  const toast = useToast()

  const [products, setProducts] = useState([])
  const [garment, setGarment] = useState('camiseta')
  const [color, setColor] = useState('negro')
  const [size, setSize] = useState(null)
  const [file, setFile] = useState(null)
  const [removeWhite, setRemoveWhite] = useState(false)
  const [design, setDesign] = useState(null)
  const [zones, setZones] = useState(['centro'])
  const [views, setViews] = useState(null) // { frente, espalda } canvas
  const [busy, setBusy] = useState(null)
  const [lightbox, setLightbox] = useState(null)
  const [missing, setMissing] = useState(null)
  const [failed3D, setFailed3D] = useState(false)
  const [focus, setFocus] = useState(null) // zona que se resalta en 3D
  const [dragOver, setDragOver] = useState(false)
  const fileInput = useRef(null)
  const frontRef = useRef(null)
  const backRef = useRef(null)

  useEffect(() => {
    document.title = 'Diseña la tuya · CIENTOVENTIUNO'
    return () => { document.title = HOME_TITLE }
  }, [])
  useEffect(() => { listProducts().then(setProducts).catch(() => setProducts([])) }, [])

  const product = products.find((p) => p.id === GARMENTS[garment].productId)
  // Colores de la tienda que tienen foto base para esta prenda.
  const colors = useMemo(() => {
    const base = GARMENTS[garment].colors
    if (!product) return base.map((k) => ({ key: k, name: k.toUpperCase(), hex: '#555' }))
    return product.variants
      .map((v) => ({ key: colorKey(v.colorName), name: v.colorName, hex: v.color }))
      .filter((c) => c.key && base.includes(c.key))
  }, [garment, product])
  const colorName = colors.find((c) => c.key === color)?.name || color.toUpperCase()

  // Al cambiar de prenda se conserva el color si existe; la talla se vuelve a escoger si no existe.
  useEffect(() => {
    if (!GARMENTS[garment].colors.includes(color)) setColor(GARMENTS[garment].colors[0])
  }, [garment, color])
  useEffect(() => {
    if (size && product && !product.sizes.includes(size)) setSize(null)
  }, [product, size])

  // Prepara la imagen del cliente (reducida, sin fondo blanco si se pidió).
  useEffect(() => {
    if (!file) { setDesign(null); return }
    let alive = true
    setBusy('preparar')
    prepareDesign(file, removeWhite)
      .then((d) => alive && setDesign(d))
      .catch((err) => { if (alive) { toast.error(err.message); setDesign(null) } })
      .finally(() => alive && setBusy(null))
    return () => { alive = false }
  }, [file, removeWhite]) // eslint-disable-line react-hooks/exhaustive-deps

  // Dibuja frente y espalda.
  useEffect(() => {
    let alive = true
    Promise.all([
      renderSide(garment, color, 'frente', design, zones),
      renderSide(garment, color, 'espalda', design, zones),
    ]).then(([frente, espalda]) => {
      if (!alive) return
      for (const [ref, c] of [[frontRef, frente], [backRef, espalda]]) {
        const ctx = ref.current?.getContext('2d')
        if (ctx) ctx.drawImage(c, 0, 0)
      }
      setViews({ frente, espalda })
    }).catch(() => alive && toast.error('No se pudo cargar la foto de la prenda'))
    return () => { alive = false }
  }, [garment, color, design, zones]) // eslint-disable-line react-hooks/exhaustive-deps

  const pick = (e) => {
    const f = e.target.files?.[0] || e.dataTransfer?.files?.[0]
    if (e.target.value) e.target.value = ''
    if (!f) return
    if (!TYPES.includes(f.type)) { toast.error('Sube una imagen PNG, JPG o WEBP'); return }
    if (f.size > MAX_FILE) { toast.error('La imagen pesa más de 10 MB'); return }
    setFile(f)
    setMissing(null)
  }

  const toggleZone = (id) => {
    const adding = !zones.includes(id)
    setZones((z) => (z.includes(id) ? z.filter((x) => x !== id) : [...z, id]))
    if (adding) setFocus({ id, n: Date.now() })
    setMissing(null)
  }

  const basePrice = product?.price ?? null
  const price = basePrice == null ? null : designPrice(basePrice, zones)
  const labels = zoneLabels(zones)

  // Revisa que esté todo antes de cotizar, descargar o comprar.
  const check = (needSize) => {
    if (!design) { setMissing('imagen'); toast.info('Primero sube tu imagen'); return false }
    if (!zones.length) { setMissing('zonas'); toast.info('Escoge al menos una ubicación'); return false }
    if (needSize && !size) { setMissing('talla'); toast.info('Escoge tu talla'); return false }
    return true
  }

  const summary = () => [
    'Hola, quiero cotizar una prenda personalizada:',
    `• ${GARMENTS[garment].label} · ${colorName}${size ? ` · Talla ${size}` : ''}`,
    `• Ubicaciones: ${labels.join(', ')}`,
    price != null ? `• Precio en la página: ${formatCOP(price)} (envío incluido)` : null,
    'Te envío la imagen de mi diseño.',
  ].filter(Boolean).join('\n')

  const combined = async () => toBlob(sideBySide(views.frente, views.espalda), 'image/jpeg', 0.9)
  const fileName = `diseno-${garment}-${color}.jpg`

  const download = async () => {
    if (!check(false) || !views) return
    const blob = await combined()
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = fileName
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 2000)
  }

  const whatsapp = async () => {
    if (!check(false) || !views) return
    const text = summary()
    try {
      const shareFile = new File([await combined()], fileName, { type: 'image/jpeg' })
      if (navigator.canShare?.({ files: [shareFile] })) {
        await navigator.share({ files: [shareFile], text })
        return
      }
    } catch (err) {
      if (err?.name === 'AbortError') return
    }
    // Sin compartir directo: se descarga la imagen y se abre WhatsApp con el resumen.
    await download()
    toast.info('Descargamos tu diseño: adjúntalo en el chat de WhatsApp', 6000)
    window.open(`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(text)}`, '_blank', 'noopener')
  }

  const addToCart = async () => {
    if (!check(true) || !views || !product) return
    if (!customer) {
      toast.info('Ingresa o crea tu cuenta para añadir prendas a la bolsa')
      goLogin()
      return
    }
    setBusy('carrito')
    try {
      const form = new FormData()
      form.append('original', await toBlob(design, 'image/png'), 'original.png')
      form.append('frente', await toBlob(views.frente), 'frente.webp')
      form.append('espalda', await toBlob(views.espalda), 'espalda.webp')
      const { designId } = await uploadDesign(form)
      const onlyBack = zones.every((z) => z === 'espalda')
      addCustom({
        id: product.id,
        name: `${product.name} personalizada`,
        price,
        image: `/img/diseno-${designId}-${onlyBack ? 'espalda' : 'frente'}.webp`,
        selectedSize: size,
        selectedColor: colorName,
        custom: { designId, zones: [...zones] },
      })
      toast.success('Tu prenda personalizada quedó en la bolsa')
      openCart()
    } catch (err) {
      toast.error(err.message)
    } finally {
      setBusy(null)
    }
  }

  // Fotos para ampliar: solo se crean cuando se abre la galería.
  const gallery = useMemo(
    () => (lightbox != null && views ? [views.frente.toDataURL('image/jpeg', 0.9), views.espalda.toDataURL('image/jpeg', 0.9)] : []),
    [lightbox != null, views], // eslint-disable-line react-hooks/exhaustive-deps
  )
  const thumb = useMemo(() => design?.toDataURL(), [design])
  // La camiseta se ve solo en 3D; si el equipo no puede mostrar 3D, se ven las fotos.
  const show3D = can3D && !failed3D && !!MODELS_3D[garment]

  return (
    <section className="px-5 pb-24 pt-32 sm:px-8 md:pt-40">
      <div className="mx-auto max-w-7xl">
        <button onClick={goBack} className="flex items-center gap-2 font-body text-sm text-chalk/60 transition-colors hover:text-grape">
          <ArrowLeft size={16} /> Volver
        </button>
        <span className="mt-6 block font-script text-3xl text-grape">Hazlo aquí</span>
        <h1 className="section-title mt-1">Diseña tu propia prenda</h1>
        <p className="mt-4 max-w-2xl font-body text-chalk/75">
          Sube tu imagen, escoge dónde quieres estamparla y mira al instante cómo queda de frente y de espaldas.
        </p>

        <div className="mt-10 grid gap-6 lg:grid-cols-[1fr_420px] lg:gap-10">
          {/* Vista previa */}
          <div className={show3D ? 'sticky top-20 z-20 order-1 self-start lg:top-28' : 'order-2 lg:order-1'}>
            {show3D && (
              <Suspense fallback={<div className={`flex items-center justify-center rounded-2xl ring-1 ring-white/10 ${VIEW_H}`}><Loader2 size={32} className="animate-spin text-grape" /></div>}>
                <Garment3D
                  key={garment}
                  className={VIEW_H}
                  garment={garment}
                  color={color}
                  design={design}
                  zones={zones}
                  focus={focus}
                  onError={() => { setFailed3D(true); toast.info('Tu dispositivo no pudo mostrar la vista 3D; te mostramos las fotos') }}
                />
              </Suspense>
            )}
            <div className={`grid gap-4 sm:grid-cols-2 ${show3D ? 'hidden' : ''}`}>
              {[['Frente', frontRef, 0], ['Espalda', backRef, 1]].map(([label, ref, i]) => (
                <figure key={label} className="relative">
                  <button
                    type="button"
                    onClick={() => views && setLightbox(i)}
                    aria-label={`Ampliar vista de ${label.toLowerCase()}`}
                    className="group relative block w-full overflow-hidden ring-1 ring-white/10"
                  >
                    <canvas ref={ref} width={PHOTO_W} height={PHOTO_H} className="block h-auto w-full bg-white/5" />
                    <span className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center bg-ink/70 text-white opacity-80 transition-opacity group-hover:opacity-100">
                      <Maximize2 size={16} />
                    </span>
                    {busy === 'preparar' && (
                      <span className="absolute inset-0 flex items-center justify-center bg-ink/40">
                        <Loader2 size={32} className="animate-spin text-white" />
                      </span>
                    )}
                  </button>
                  <figcaption className="mt-2 text-center font-display text-lg uppercase tracking-widest2 text-chalk/70">{label}</figcaption>
                </figure>
              ))}
            </div>
          </div>

          {/* Pasos */}
          <div className="order-2 flex flex-col gap-5 lg:order-2">
            <Step n={1} label="Escoge tu prenda" done={!!size}>
              <div className="grid grid-cols-3 gap-3">
                {Object.entries(GARMENTS).map(([key, g]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setGarment(key)}
                    aria-pressed={garment === key}
                    className={`relative flex flex-col items-center gap-2 overflow-hidden rounded-xl p-2 ring-2 transition-all duration-300 active:scale-95 ${garment === key ? 'bg-grape/15 ring-grape shadow-[0_0_20px_rgba(138,43,226,0.35)]' : 'ring-white/10 hover:-translate-y-0.5 hover:ring-white/40'}`}
                  >
                    <img src={basePhoto(key, 'beige', 'frente')} alt="" className="aspect-[928/1152] w-full rounded-lg object-cover" />
                    <span className="text-center font-display text-sm uppercase leading-tight tracking-wide text-white">{g.label}</span>
                    {can3D && MODELS_3D[key] && (
                      <span className="absolute left-1.5 top-1.5 rounded-full bg-ink/80 px-1.5 py-0.5 font-body text-[10px] font-bold text-grape ring-1 ring-grape/50">3D</span>
                    )}
                  </button>
                ))}
              </div>

              <p className="mb-3 mt-6 font-display text-lg uppercase tracking-widest2 text-chalk">
                Color: <span className="text-white">{colorName}</span>
              </p>
              <div className="flex flex-wrap gap-3">
                {colors.map((c) => (
                  <button
                    key={c.key}
                    type="button"
                    onClick={() => setColor(c.key)}
                    aria-label={c.name}
                    title={c.name}
                    aria-pressed={color === c.key}
                    className={`h-10 w-10 rounded-full ring-2 ring-offset-2 ring-offset-ink transition-all duration-300 hover:scale-110 active:scale-95 ${color === c.key ? 'scale-110 ring-grape' : 'ring-white/15'}`}
                    style={{ backgroundColor: c.hex }}
                  />
                ))}
              </div>

              <p className="mb-3 mt-6 font-display text-lg uppercase tracking-widest2 text-chalk">
                Talla{size && <>: <span className="text-white">{size}</span></>}
              </p>
              <div className={`flex flex-wrap gap-3 ${missing === 'talla' ? 'animate-shake' : ''}`}>
                {(product?.sizes || []).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => { setSize(s); setMissing(null) }}
                    aria-pressed={size === s}
                    className={`min-w-[3.2rem] rounded-lg px-3 py-2 font-display text-lg uppercase tracking-widest2 transition-all ${
                      size === s ? 'bg-grape text-white ring-2 ring-grape' : missing === 'talla' ? 'text-white ring-1 ring-red-400/70' : 'text-white ring-1 ring-white/20 hover:ring-grape'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </Step>

            <Step n={2} label="Sube tu imagen" done={!!design} delay={80}>
              <input ref={fileInput} type="file" accept={TYPES.join(',')} onChange={pick} className="hidden" />
              <button
                type="button"
                onClick={() => fileInput.current?.click()}
                onDragOver={(e) => { e.preventDefault(); setDragOver(true) }}
                onDragLeave={() => setDragOver(false)}
                onDrop={(e) => { e.preventDefault(); setDragOver(false); pick(e) }}
                className={`group flex w-full items-center gap-4 rounded-xl border-2 border-dashed p-4 text-left transition-all duration-300 hover:border-grape hover:bg-grape/10 ${
                  dragOver ? 'scale-[1.02] border-grape bg-grape/15' : missing === 'imagen' ? 'animate-shake border-red-400/70' : 'border-white/25'
                }`}
              >
                {design ? (
                  <img src={thumb} alt="Tu imagen" className="h-16 w-16 flex-shrink-0 rounded-lg bg-[repeating-conic-gradient(#333_0_25%,#222_0_50%)] bg-[length:12px_12px] object-contain" />
                ) : (
                  <span className="flex h-16 w-16 flex-shrink-0 items-center justify-center rounded-lg bg-grape/15 text-grape transition-transform duration-300 group-hover:-translate-y-1 group-hover:scale-105">
                    {busy === 'preparar' ? <Loader2 size={30} className="animate-spin" /> : <ImagePlus size={30} />}
                  </span>
                )}
                <span className="font-body text-sm text-chalk/80">
                  <span className="block font-display text-lg uppercase tracking-widest2 text-white">{file ? 'Cambiar imagen' : 'Subir mi imagen'}</span>
                  {file ? file.name : 'Toca aquí o arrastra tu imagen · PNG, JPG o WEBP hasta 10 MB'}
                </span>
              </button>
              <label className="mt-3 flex items-center gap-3 font-body text-sm text-chalk/80">
                <input type="checkbox" checked={removeWhite} onChange={(e) => setRemoveWhite(e.target.checked)} className="accent-grape" />
                Quitar fondo blanco
              </label>
              <p className="mt-2 font-body text-xs text-chalk/50">Para mejores resultados usa un PNG con fondo transparente y buena resolución.</p>
            </Step>

            <Step
              n={3}
              label="¿Dónde lo quieres?"
              done={zones.length > 0}
              delay={160}
              aside={zones.length > 0 && (
                <span className="rounded-full bg-grape/20 px-2.5 py-1 font-body text-xs font-semibold text-grape ring-1 ring-grape/40">
                  {zones.length} {zones.length === 1 ? 'zona' : 'zonas'}
                </span>
              )}
            >
              <p className="mb-3 font-body text-sm text-chalk/60">
                Puedes marcar varias.{show3D ? ' Al tocar una, la prenda gira para mostrártela.' : ''}
              </p>
              <div className={`grid grid-cols-2 gap-2.5 ${missing === 'zonas' ? 'animate-shake' : ''}`}>
                {ZONES.map((z) => {
                  const on = zones.includes(z.id)
                  return (
                    <button
                      key={z.id}
                      type="button"
                      onClick={() => toggleZone(z.id)}
                      aria-pressed={on}
                      className={`relative flex items-center gap-2.5 rounded-xl p-2.5 pr-7 text-left ring-1 transition-all duration-300 active:scale-[0.97] ${
                        on
                          ? 'bg-gradient-to-br from-grape/25 to-plum/20 ring-grape shadow-[0_0_18px_rgba(138,43,226,0.3)]'
                          : 'bg-white/[0.03] ring-white/10 hover:-translate-y-0.5 hover:ring-white/35'
                      } ${z.id === 'espalda' ? 'col-span-2' : ''}`}
                    >
                      <ZoneIcon garment={garment} id={z.id} on={on} />
                      <span className="min-w-0 flex-1">
                        <span className="block font-display text-[15px] uppercase leading-tight tracking-wide text-white">{z.label}</span>
                        <span className="block font-body text-[11px] leading-snug text-chalk/60">{z.sub}</span>
                        <span className="block font-body text-xs font-semibold text-grape">+{formatCOP(z.price)}</span>
                      </span>
                      <span
                        className={`absolute right-2 top-2 flex h-5 w-5 items-center justify-center rounded-md border-2 transition-all duration-300 ${
                          on ? 'scale-110 border-grape bg-grape' : 'border-white/25'
                        }`}
                      >
                        {on && <Check size={12} strokeWidth={3.5} className="text-white" />}
                      </span>
                    </button>
                  )
                })}
              </div>
            </Step>

            {/* Precio y botones */}
            <div className="animate-promoIn rounded-2xl border border-white/10 bg-plum/20 p-5" style={{ animationDelay: '240ms' }}>
              <dl className="space-y-1.5 font-body text-sm text-chalk/70">
                <div className="flex justify-between"><dt>{GARMENTS[garment].label}</dt><dd>{basePrice != null ? formatCOP(basePrice) : '—'}</dd></div>
                <div className="flex justify-between"><dt>Envío incluido</dt><dd>{formatCOP(DESIGN_BASE)}</dd></div>
                {ZONES.filter((z) => zones.includes(z.id)).map((z) => (
                  <div key={z.id} className="flex justify-between"><dt>{z.label}</dt><dd>{formatCOP(z.price)}</dd></div>
                ))}
                <div className="flex items-baseline justify-between border-t border-white/10 pt-3">
                  <dt className="font-display text-xl uppercase tracking-widest2 text-white">Total</dt>
                  <dd className="font-display text-3xl text-white">{price != null ? formatCOP(price) : '—'}</dd>
                </div>
              </dl>
              <p className="mt-3 flex items-center gap-2 font-body text-xs text-emerald-400">
                <Truck size={16} /> Envío gratis a toda Colombia (ya va en el precio)
              </p>

              <div className="mt-5 flex flex-col gap-3">
                <button type="button" onClick={addToCart} disabled={busy === 'carrito' || !product} className="btn-primary w-full disabled:opacity-60 disabled:hover:scale-100">
                  {busy === 'carrito' ? <Loader2 size={20} className="animate-spin" /> : <ShoppingBag size={20} />}
                  {busy === 'carrito' ? 'Guardando tu diseño...' : 'Agregar al carrito'}
                </button>
                <button type="button" onClick={whatsapp} className="btn-ghost w-full">
                  <MessageCircle size={20} /> Cotizar por WhatsApp con un asesor
                </button>
                <button type="button" onClick={download} className="flex items-center justify-center gap-2 py-2 font-body text-sm text-chalk/70 transition-colors hover:text-grape">
                  <Download size={16} /> Descargar mi diseño
                </button>
              </div>
              <p className="mt-3 font-body text-xs leading-relaxed text-chalk/50">
                En Bogotá puedes pagar la mitad ahora y la otra mitad cuando recibas tu prenda.
              </p>
              <p className="mt-2 font-body text-xs leading-relaxed text-chalk/50">
                La vista previa es una guía: el tamaño y la posición final los ajustamos contigo antes de estampar.
              </p>
            </div>
          </div>
        </div>
      </div>

      {lightbox != null && gallery.length > 0 && (
        <Lightbox images={gallery} index={lightbox} alt="Tu diseño" onIndex={setLightbox} onClose={() => setLightbox(null)} />
      )}
    </section>
  )
}
