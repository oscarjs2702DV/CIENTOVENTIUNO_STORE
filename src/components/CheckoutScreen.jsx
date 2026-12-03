import { useEffect, useState } from 'react'
import { ArrowLeft, Lock, ShoppingBag } from 'lucide-react'
import { useCart } from '../store/cartStore'
import { useUI } from '../store/uiStore'
import { HOME_TITLE } from '../lib/seo'
import { useCustomer } from '../store/customerStore'
import { formatCOP } from '../data/products'
import { FREE_SHIPPING_FROM, BOGOTA_SHIPPING } from '../data/info'
import { createOrder } from '../lib/api'
import { zoneLabels } from '../data/disena'

const field =
  'w-full rounded-xl border border-white/15 bg-plum/20 px-3.5 py-2.5 font-body text-white placeholder:text-chalk/30 focus:border-grape focus:outline-none [color-scheme:dark]'

const DEPARTMENTS = [
  'Bogotá D.C.', 'Amazonas', 'Antioquia', 'Arauca', 'Atlántico', 'Bolívar', 'Boyacá', 'Caldas', 'Caquetá',
  'Casanare', 'Cauca', 'Cesar', 'Chocó', 'Córdoba', 'Cundinamarca', 'Guainía', 'Guaviare', 'Huila',
  'La Guajira', 'Magdalena', 'Meta', 'Nariño', 'Norte de Santander', 'Putumayo', 'Quindío', 'Risaralda',
  'San Andrés y Providencia', 'Santander', 'Sucre', 'Tolima', 'Valle del Cauca', 'Vaupés', 'Vichada',
]

const DRAFT = 'c121-datos-envio'
const readDraft = () => {
  try { return JSON.parse(localStorage.getItem(DRAFT)) || {} } catch { return {} }
}

function Input({ label, id, full, ...props }) {
  return (
    <div className={full ? 'sm:col-span-2' : ''}>
      <label htmlFor={id} className="mb-1.5 block font-body text-sm text-chalk/70">{label}</label>
      <input id={id} className={field} {...props} />
    </div>
  )
}

export default function CheckoutScreen() {
  const items = useCart((s) => s.items)
  const subtotal = items.reduce((s, i) => s + i.price * i.qty, 0)
  const backToStore = useUI((s) => s.backToStore)
  const user = useCustomer((s) => s.user)
  const userLoading = useCustomer((s) => s.loading)
  const paymentsAvailable = useCustomer((s) => s.paymentsAvailable)
  const goLogin = useUI((s) => s.goLogin)
  const [form, setForm] = useState(() => {
    const { email, ...draft } = readDraft() // el correo no se recuerda: siempre es el de la cuenta
    return {
      name: '', phone: '', docType: 'CC', doc: '',
      department: 'Bogotá D.C.', city: 'Bogotá', address: '', notes: '', ...draft,
    }
  })
  const [payMode, setPayMode] = useState('completo')
  const [accept, setAccept] = useState(false)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => { document.title = 'Pagar · CIENTOVENTIUNO'; return () => { document.title = HOME_TITLE } }, [])
  useEffect(() => {
    if (user) setForm((f) => ({ ...f, name: f.name || user.name || '' }))
  }, [user])

  const hasCustom = items.some((i) => i.custom)
  // Las prendas personalizadas ya traen el envío en su precio.
  const freeShipping = hasCustom || items.some((i) => i.price > FREE_SHIPPING_FROM)
  const bogota = form.department === 'Bogotá D.C.'
  const onDelivery = !freeShipping && !bogota
  const shipping = freeShipping || !bogota ? 0 : BOGOTA_SHIPPING
  const total = subtotal + shipping
  // Mitad ahora y mitad al recibir: solo con prendas personalizadas y envío en Bogotá.
  const canHalf = hasCustom && bogota
  const half = canHalf && payMode === 'mitad'
  const payNow = half ? Math.ceil(total / 2) : total
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  const submit = async (e) => {
    e.preventDefault()
    setError(null)
    setSending(true)
    // Los datos de envío (sin el carrito) se recuerdan en este navegador para la próxima compra.
    try { const { notes, ...keep } = form; localStorage.setItem(DRAFT, JSON.stringify(keep)) } catch { /* sin almacenamiento */ }
    try {
      const { checkoutUrl } = await createOrder({
        buyer: { ...form, email: user.email },
        items: items.map((i) => ({ id: i.id, size: i.selectedSize, color: i.selectedColor, qty: i.qty, ...(i.custom ? { custom: i.custom } : {}) })),
        payMode: half ? 'mitad' : 'completo',
      })
      window.location.assign(checkoutUrl)
    } catch (err) {
      setError(err.message)
      setSending(false)
    }
  }

  if (!user) {
    return (
      <section className="flex flex-col items-center gap-6 px-5 pb-24 pt-40 text-center">
        <Lock size={48} className="text-white/20" />
        <h1 className="section-title">{userLoading ? 'Cargando...' : 'Ingresa para comprar'}</h1>
        {!userLoading && (
          <>
            <p className="max-w-md font-body text-chalk/70">Para hacer un pedido necesitas una cuenta. Así puedes seguir tus compras y no repetir tus datos.</p>
            <button onClick={goLogin} className="btn-primary">Ingresar o crear cuenta</button>
          </>
        )}
      </section>
    )
  }

  if (items.length === 0) {
    return (
      <section className="flex flex-col items-center gap-6 px-5 pb-24 pt-40 text-center">
        <ShoppingBag size={48} className="text-white/20" />
        <h1 className="section-title">Tu carrito está vacío</h1>
        <button onClick={backToStore} className="btn-primary">Ver la tienda</button>
      </section>
    )
  }

  return (
    <section className="px-5 pb-24 pt-32 sm:px-8 md:pt-40">
      <div className="mx-auto max-w-6xl">
        <button onClick={backToStore} className="flex items-center gap-2 font-body text-sm text-chalk/60 transition-colors hover:text-grape">
          <ArrowLeft size={16} /> Seguir comprando
        </button>
        <h1 className="section-title mt-6">Finalizar compra</h1>

        <form onSubmit={submit} className="mt-10 grid gap-12 lg:grid-cols-[1fr_380px]">
          <div className="space-y-10">
            <fieldset>
              <legend className="font-display text-2xl uppercase tracking-widest2 text-white">Tus datos</legend>
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <Input label="Nombre completo" id="co-nombre" full required maxLength={120} autoComplete="name" value={form.name} onChange={set('name')} />
                <div>
                  <span className="mb-1.5 block font-body text-sm text-chalk/70">Correo (el de tu cuenta)</span>
                  <p className="truncate rounded-xl border border-white/5 px-3.5 py-2.5 font-body text-chalk/60">{user.email}</p>
                </div>
                <Input label="Celular" id="co-celular" type="tel" required pattern="[0-9 +()\-]{7,20}" autoComplete="tel" value={form.phone} onChange={set('phone')} />
                <div>
                  <label htmlFor="co-tipo" className="mb-1.5 block font-body text-sm text-chalk/70">Tipo de documento</label>
                  <select id="co-tipo" className={field} value={form.docType} onChange={set('docType')}>
                    <option value="CC">Cédula de ciudadanía</option>
                    <option value="CE">Cédula de extranjería</option>
                    <option value="TI">Tarjeta de identidad</option>
                    <option value="PP">Pasaporte</option>
                    <option value="NIT">NIT</option>
                  </select>
                </div>
                <Input label="Número de documento" id="co-doc" required pattern="[0-9A-Za-z.\-]{4,20}" value={form.doc} onChange={set('doc')} />
              </div>
            </fieldset>

            <fieldset>
              <legend className="font-display text-2xl uppercase tracking-widest2 text-white">Dirección de envío</legend>
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="co-depto" className="mb-1.5 block font-body text-sm text-chalk/70">Departamento</label>
                  <select id="co-depto" className={field} value={form.department} onChange={set('department')}>
                    {DEPARTMENTS.map((d) => <option key={d}>{d}</option>)}
                  </select>
                </div>
                <Input label="Ciudad o municipio" id="co-ciudad" required maxLength={80} autoComplete="address-level2" value={form.city} onChange={set('city')} />
                <Input label="Dirección (con barrio, apto o casa)" id="co-dir" full required maxLength={200} autoComplete="street-address" value={form.address} onChange={set('address')} />
                <div className="sm:col-span-2">
                  <label htmlFor="co-notas" className="mb-1.5 block font-body text-sm text-chalk/70">Notas para la entrega (opcional)</label>
                  <textarea id="co-notas" rows={2} maxLength={300} className={field} value={form.notes} onChange={set('notes')} />
                </div>
              </div>
            </fieldset>
          </div>

          <aside className="lg:sticky lg:top-32 lg:self-start">
            <div className="rounded-2xl border border-white/10 bg-plum/20 p-6">
              <h2 className="font-display text-2xl uppercase tracking-widest2 text-white">Tu pedido</h2>
              <ul className="mt-5 space-y-4">
                {items.map((i) => (
                  <li key={i.lineId} className="flex gap-3">
                    <img src={i.image} alt={i.name} className="h-16 w-14 flex-shrink-0 rounded-lg object-cover ring-1 ring-white/10" />
                    <div className="flex-1 font-body text-sm">
                      <p className="font-display text-base uppercase tracking-wide text-white">{i.name}</p>
                      <p className="text-chalk/60">{i.selectedColor} · Talla {i.selectedSize} · x{i.qty}</p>
                      {i.custom && <p className="text-xs text-grape">Personalizada · {zoneLabels(i.custom.zones).join(' + ')}</p>}
                    </div>
                    <span className="font-display text-lg text-white">{formatCOP(i.price * i.qty)}</span>
                  </li>
                ))}
              </ul>
              <dl className="mt-6 space-y-2 border-t border-white/10 pt-4 font-body text-sm">
                <div className="flex justify-between text-chalk/70"><dt>Subtotal</dt><dd>{formatCOP(subtotal)}</dd></div>
                <div className="flex justify-between text-chalk/70">
                  <dt>Envío</dt><dd className={freeShipping ? 'text-emerald-400' : ''}>{freeShipping ? 'Gratis' : onDelivery ? 'Contra entrega' : formatCOP(shipping)}</dd>
                </div>
                <div className="flex items-baseline justify-between pt-2">
                  <dt className="font-display text-xl uppercase tracking-widest2 text-white">Total</dt>
                  <dd className="font-display text-3xl text-white">{formatCOP(total)}</dd>
                </div>
              </dl>
              {canHalf && (
                <fieldset className="mt-5 space-y-2 border-t border-white/10 pt-4 font-body text-sm">
                  <legend className="sr-only">Forma de pago</legend>
                  <label className="flex cursor-pointer gap-3 text-chalk/80">
                    <input type="radio" name="pago" value="completo" checked={!half} onChange={() => setPayMode('completo')} className="mt-1 accent-grape" />
                    <span>Pagar todo ahora ({formatCOP(total)})</span>
                  </label>
                  <label className="flex cursor-pointer gap-3 text-chalk/80">
                    <input type="radio" name="pago" value="mitad" checked={half} onChange={() => setPayMode('mitad')} className="mt-1 accent-grape" />
                    <span>
                      Pagar la mitad ahora (<b className="text-white">{formatCOP(Math.ceil(total / 2))}</b>) y la otra mitad
                      ({formatCOP(total - Math.ceil(total / 2))}) cuando recibas tu pedido. Solo en Bogotá.
                    </span>
                  </label>
                </fieldset>
              )}
              {half && (
                <div className="mt-3 flex items-baseline justify-between font-body text-sm">
                  <span className="text-chalk/70">Pagas ahora</span>
                  <span className="font-display text-2xl text-grape">{formatCOP(payNow)}</span>
                </div>
              )}
              {onDelivery && (
                <p className="mt-3 font-body text-xs leading-relaxed text-chalk/60">
                  Fuera de Bogotá enviamos por Servientrega o Interrapidísimo; el valor del envío se lo pagas a la transportadora al recibir.
                </p>
              )}

              <label className="mt-6 flex gap-3 font-body text-xs leading-relaxed text-chalk/70">
                <input type="checkbox" required checked={accept} onChange={(e) => setAccept(e.target.checked)} className="mt-0.5 accent-grape" />
                <span>
                  Acepto los <a href="#/info/terminos" target="_blank" className="text-grape hover:underline">términos y condiciones</a> y
                  la <a href="#/info/privacidad" target="_blank" className="text-grape hover:underline">política de privacidad</a>.
                </span>
              </label>

              {error && <p role="alert" className="mt-4 rounded-xl border border-red-500/40 bg-red-500/10 px-3 py-2 font-body text-sm text-red-300">{error}</p>}

              <button type="submit" disabled={sending || !paymentsAvailable} className="btn-primary mt-6 w-full disabled:opacity-60 disabled:hover:scale-100">
                <Lock size={18} /> {!paymentsAvailable ? 'Pagos en línea muy pronto' : sending ? 'Abriendo el pago...' : half ? `Pagar ${formatCOP(payNow)} con Wompi` : 'Pagar con Wompi'}
              </button>
              <p className="mt-3 text-center font-body text-xs text-chalk/50">
                {paymentsAvailable
                  ? 'Te llevaremos a Wompi (Bancolombia) para pagar con tarjeta, PSE, Nequi o Bancolombia.'
                  : 'Estamos activando el pago en línea. Mientras tanto, haz tu pedido escribiéndonos por Instagram.'}
              </p>
            </div>
          </aside>
        </form>
      </div>
    </section>
  )
}
