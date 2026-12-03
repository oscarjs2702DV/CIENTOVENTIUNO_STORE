// Pedidos y pagos con Wompi.
// - POST /api/pedidos            crea el pedido (precios tomados de D1) y devuelve el link de pago.
// - GET  /api/pedidos/:ref?id=   estado del pedido; con ?id consulta la transacción a Wompi.
// - POST /api/wompi/eventos      aviso de Wompi (firma verificada con WOMPI_EVENTS_SECRET).
// Variables: WOMPI_PUBLIC_KEY (wrangler.jsonc). Secretos en Cloudflare: WOMPI_INTEGRITY_SECRET y WOMPI_EVENTS_SECRET.

import { sendSaleNotice, sendPaidEmail, sendShippedEmail, sendDeliveredEmail } from './welcome.js'
import { CARRIERS } from '../src/data/envios.js'
import { designInfo } from './disenos.js'
import { GARMENTS, ZONE_IDS, colorByKey, colorKey, designPrice, garmentByProduct } from '../src/data/disena.js'

export const FREE_SHIPPING_FROM = 70000
// Bogotá tiene tarifa fija; fuera de Bogotá el envío lo cobra la transportadora al recibir.
export const BOGOTA_SHIPPING = 10000
const MAX_QTY = 10

export class OrderError extends Error {
  constructor(message, status = 400) { super(message); this.status = status }
}

let schemaReady
function ensureSchema(env) {
  schemaReady ??= env.DB.batch([
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS orders (
      reference TEXT PRIMARY KEY,
      status TEXT NOT NULL DEFAULT 'PENDING',
      items TEXT NOT NULL,
      subtotal INTEGER NOT NULL,
      shipping INTEGER NOT NULL,
      total INTEGER NOT NULL,
      buyer TEXT NOT NULL,
      transaction_id TEXT,
      payment_method TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )`),
    env.DB.prepare('CREATE INDEX IF NOT EXISTS orders_created ON orders(created_at)'),
  ]).then(async () => {
    // Pago de la mitad (prendas personalizadas en Bogotá): lo que se cobra ahora y el saldo.
    // Columnas añadidas después: si ya existen, D1 avisa y se ignora.
    // Seguimiento: etapa ('', produccion, enviado, entregado), transportadora y guía.
    for (const col of ["pay_mode TEXT NOT NULL DEFAULT 'completo'", 'pay_now INTEGER', 'balance INTEGER NOT NULL DEFAULT 0',
      "stage TEXT NOT NULL DEFAULT ''", 'carrier TEXT', 'carrier_name TEXT', 'tracking TEXT', 'shipped_at TEXT', 'delivered_at TEXT']) {
      await env.DB.prepare(`ALTER TABLE orders ADD COLUMN ${col}`).run().catch((err) => {
        if (!/duplicate column/i.test(String(err?.message))) throw err
      })
    }
  }).catch((err) => { schemaReady = null; throw err })
  return schemaReady
}

const sha256 = async (s) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))]
  .map((b) => b.toString(16).padStart(2, '0')).join('')

const wompiApi = (env) => (env.WOMPI_PUBLIC_KEY || '').startsWith('pub_prod_')
  ? 'https://production.wompi.co/v1' : 'https://sandbox.wompi.co/v1'

function field(v, name, max, re) {
  const s = typeof v === 'string' ? v.trim() : ''
  if (!s) throw new OrderError(`Falta: ${name}`)
  if (s.length > max || (re && !re.test(s))) throw new OrderError(`${name} no es válido`)
  return s
}

function parseBuyer(b) {
  if (!b || typeof b !== 'object') throw new OrderError('Faltan tus datos')
  const docType = ['CC', 'CE', 'NIT', 'PP', 'TI'].includes(b.docType) ? b.docType : 'CC'
  return {
    name: field(b.name, 'Nombre', 120),
    email: field(b.email, 'Correo', 160, /^[^\s@]+@[^\s@]+\.[^\s@]+$/).toLowerCase(),
    phone: field(b.phone, 'Celular', 20, /^[0-9 +()-]{7,20}$/),
    docType,
    doc: field(b.doc, 'Documento', 20, /^[0-9A-Za-z.-]{4,20}$/),
    department: field(b.department, 'Departamento', 60),
    city: field(b.city, 'Ciudad', 80),
    address: field(b.address, 'Dirección', 200),
    notes: typeof b.notes === 'string' ? b.notes.trim().slice(0, 300) : '',
  }
}

async function buildItems(env, raw, customer) {
  if (!Array.isArray(raw) || raw.length < 1 || raw.length > 30) throw new OrderError('Tu carrito está vacío')
  const ids = [...new Set(raw.map((i) => String(i?.id || '')))]
  const { results } = await env.DB.prepare(
    `SELECT id,name,price,stock,sizes,variants FROM products WHERE id IN (${ids.map(() => '?').join(',')})`
  ).bind(...ids).all()
  const byId = Object.fromEntries(results.map((p) => [p.id, p]))
  const perProduct = {}
  const items = []
  for (const i of raw) {
    const p = byId[i?.id]
    if (!p) throw new OrderError('Un producto de tu carrito ya no existe')
    const qty = Number(i.qty)
    if (!Number.isInteger(qty) || qty < 1 || qty > MAX_QTY) throw new OrderError('Cantidad no válida')
    const sizes = JSON.parse(p.sizes)
    if (sizes.length && !sizes.includes(i.size)) throw new OrderError(`Talla no válida para ${p.name}`)
    if (i.custom) {
      // Prenda personalizada: se hace por pedido, no usa el inventario.
      items.push(await customItem(env, p, i, qty, customer))
      continue
    }
    const colors = JSON.parse(p.variants).map((v) => v.colorName)
    if (!colors.includes(i.color)) throw new OrderError(`Color no válido para ${p.name}`)
    perProduct[p.id] = (perProduct[p.id] || 0) + qty
    if (perProduct[p.id] > p.stock) throw new OrderError(`No hay suficientes unidades de ${p.name}`, 409)
    items.push({ id: p.id, name: p.name, price: p.price, size: i.size || '', color: i.color, qty })
  }
  return items
}

// Revisa una línea de "Diseña la tuya" y calcula su precio (prenda + ubicaciones + envío si no pasa de $70.000).
async function customItem(env, p, i, qty, customer) {
  const garment = garmentByProduct(p.id)
  const { designId, zones } = i.custom || {}
  // Las prendas personalizadas se pueden pedir en todos los colores de COLORS, aunque la tienda no tenga fotos de ese color.
  const color = colorByKey(colorKey(i.color))
  if (!garment || !color || !GARMENTS[garment].colors.includes(color.key)) throw new OrderError(`${p.name} no se puede personalizar en ese color`)
  if (!Array.isArray(zones) || !zones.length || zones.length > ZONE_IDS.length ||
      new Set(zones).size !== zones.length || !zones.every((z) => ZONE_IDS.includes(z))) {
    throw new OrderError('Ubicaciones del diseño no válidas')
  }
  const info = await designInfo(env, designId)
  if (info?.customer !== customer.id) throw new OrderError('Tu diseño ya no está guardado. Vuelve a crearlo en "Diseña la tuya".')
  const ordered = ZONE_IDS.filter((z) => zones.includes(z))
  // Zonas con su propia imagen (las demás usan la imagen principal); deben estar guardadas en el diseño.
  const saved = Array.isArray(info.own) ? info.own : []
  const own = ordered.filter((z) => saved.includes(z))
  if (own.length < ordered.length && info.main === false) throw new OrderError('A una ubicación le falta su imagen. Vuelve a crear tu diseño.')
  return {
    id: p.id, name: `${p.name} personalizada`, price: designPrice(p.price, ordered),
    size: i.size || '', color: color.name, qty, custom: { designId, zones: ordered, ...(own.length ? { own } : {}) },
  }
}

export const isBogota = (b) => b.department === 'Bogotá D.C.'
export function shippingFor(items, buyer) {
  // Las prendas personalizadas ya traen el envío en su precio.
  if (items.some((i) => i.custom)) return { shipping: 0, onDelivery: false }
  if (items.some((i) => i.price > FREE_SHIPPING_FROM)) return { shipping: 0, onDelivery: false }
  return isBogota(buyer) ? { shipping: BOGOTA_SHIPPING, onDelivery: false } : { shipping: 0, onDelivery: true }
}

const publicOrder = (o) => ({
  reference: o.reference,
  status: o.status,
  items: JSON.parse(o.items),
  subtotal: o.subtotal,
  shipping: o.shipping,
  shippingOnDelivery: Boolean(JSON.parse(o.buyer).shippingOnDelivery),
  department: JSON.parse(o.buyer).department,
  total: o.total,
  payMode: o.pay_mode || 'completo',
  payNow: o.pay_now ?? o.total,
  balance: o.balance || 0,
  stage: o.stage || '',
  carrier: o.carrier || null,
  carrierName: o.carrier_name || null,
  tracking: o.tracking || null,
  shippedAt: o.shipped_at || null,
  deliveredAt: o.delivered_at || null,
  createdAt: o.created_at,
})

// Cambia el estado una sola vez; si queda aprobado, descuenta el inventario.
// En modo pruebas (llave pub_test_) no se toca el inventario real.
const isTest = (env) => !(env.WOMPI_PUBLIC_KEY || '').startsWith('pub_prod_')

// Con llave de pruebas el pago solo se abre en las vistas previas de ramas
// (rama-cientoventiuno-store.*.workers.dev); la tienda real espera la llave pub_prod_.
const previewHost = (url) => url.hostname.endsWith('.workers.dev') && url.hostname.split('.')[0].endsWith('-cientoventiuno-store')
export const paymentsOpen = (env, url) => Boolean(env.WOMPI_PUBLIC_KEY) && (!isTest(env) || previewHost(url))

async function settle(env, order, tx) {
  if (tx.reference !== order.reference) return order
  // Con pago de la mitad, Wompi cobra solo lo de ahora (pay_now).
  if (tx.amount_in_cents !== (order.pay_now ?? order.total) * 100 || tx.currency !== 'COP') {
    console.error('Monto de Wompi no coincide', order.reference, tx.amount_in_cents)
    return order
  }
  const status = tx.status
  if (!['APPROVED', 'DECLINED', 'VOIDED', 'ERROR'].includes(status) || order.status === status) return order
  if (order.status === 'APPROVED') return order
  const now = new Date().toISOString()
  const r = await env.DB.prepare(
    `UPDATE orders SET status=?, transaction_id=?, payment_method=?, updated_at=? WHERE reference=? AND status=?`
  ).bind(status, tx.id, tx.payment_method_type || null, now, order.reference, order.status).run()
  if (r.meta.changes && status === 'APPROVED' && !JSON.parse(order.buyer).test) {
    const qty = {}
    for (const i of JSON.parse(order.items)) if (!i.custom) qty[i.id] = (qty[i.id] || 0) + i.qty
    if (Object.keys(qty).length) await env.DB.batch(Object.entries(qty).map(([id, n]) =>
      env.DB.prepare('UPDATE products SET stock = MAX(stock - ?, 0) WHERE id = ?').bind(n, id)))
  }
  // Solo quien logró cambiar el estado manda el aviso, así no llega repetido.
  if (r.meta.changes && status === 'APPROVED') {
    await Promise.all([
      sendSaleNotice(env, order, tx.payment_method_type).catch((err) => console.error('Aviso de venta falló', err)),
      sendPaidEmail(env, order).catch((err) => console.error('Correo de pago al cliente falló', err)),
    ])
  }
  return { ...order, status: r.meta.changes ? status : order.status }
}

async function create(request, env, url, body, customer) {
  const missing = ['WOMPI_PUBLIC_KEY', 'WOMPI_INTEGRITY_SECRET'].filter((k) => !env[k])
  if (missing.length) throw new OrderError(`Los pagos todavía no están configurados (falta ${missing.join(', ')})`, 503)
  if (!paymentsOpen(env, url)) throw new OrderError('Los pagos en línea abren muy pronto', 503)
  if (env.CUSTOMER_LIMIT) {
    const { success } = await env.CUSTOMER_LIMIT.limit({ key: 'pedido:' + (request.headers.get('CF-Connecting-IP') || '') })
    if (!success) throw new OrderError('Demasiados intentos. Espera un minuto.', 429)
  }
  // El correo del pedido siempre es el de la cuenta: ahí llegan el comprobante y los avisos.
  const buyer = parseBuyer({ ...body?.buyer, email: customer.email })
  const items = await buildItems(env, body?.items, customer)
  const subtotal = items.reduce((s, i) => s + i.price * i.qty, 0)
  const { shipping, onDelivery } = shippingFor(items, buyer)
  buyer.shippingOnDelivery = onDelivery
  if (isTest(env)) buyer.test = true
  buyer.customerId = customer.id
  const total = subtotal + shipping
  // Mitad ahora y mitad al recibir: solo con prendas personalizadas y envío en Bogotá.
  const half = body?.payMode === 'mitad'
  if (half && !(isBogota(buyer) && items.some((i) => i.custom))) {
    throw new OrderError('Pagar la mitad solo aplica para prendas personalizadas con envío en Bogotá')
  }
  const payNow = half ? Math.ceil(total / 2) : total
  const balance = total - payNow
  const reference = `C121-${Date.now().toString(36).toUpperCase()}-${crypto.randomUUID().slice(0, 8).toUpperCase()}`
  const now = new Date().toISOString()
  await env.DB.prepare(
    `INSERT INTO orders (reference,status,items,subtotal,shipping,total,buyer,created_at,updated_at,pay_mode,pay_now,balance)
     VALUES (?,'PENDING',?,?,?,?,?,?,?,?,?,?)`
  ).bind(reference, JSON.stringify(items), subtotal, shipping, total, JSON.stringify(buyer), now, now,
    half ? 'mitad' : 'completo', payNow, balance).run()

  const cents = payNow * 100
  const signature = await sha256(`${reference}${cents}COP${env.WOMPI_INTEGRITY_SECRET}`)
  const q = new URLSearchParams({
    'public-key': env.WOMPI_PUBLIC_KEY,
    currency: 'COP',
    'amount-in-cents': String(cents),
    reference,
    'signature:integrity': signature,
    'redirect-url': `${url.origin}/?pedido=${reference}`,
    'customer-data:email': buyer.email,
    'customer-data:full-name': buyer.name,
    'customer-data:phone-number': buyer.phone.replace(/\D/g, '').replace(/^57(?=\d{10}$)/, ''),
    'customer-data:phone-number-prefix': '+57',
    'customer-data:legal-id': buyer.doc.replace(/[^0-9A-Za-z]/g, ''),
    'customer-data:legal-id-type': buyer.docType,
  })
  return { reference, total, payNow, checkoutUrl: `https://checkout.wompi.co/p/?${q}` }
}

async function status(env, ref, txId) {
  let order = await env.DB.prepare('SELECT * FROM orders WHERE reference=?').bind(ref).first()
  if (!order) throw new OrderError('Pedido no encontrado', 404)
  if (order.status === 'PENDING' && txId && /^[\w-]{1,64}$/.test(txId)) {
    const res = await fetch(`${wompiApi(env)}/transactions/${txId}`)
    if (res.ok) {
      const { data } = await res.json()
      if (data) order = await settle(env, order, data)
    }
  }
  return publicOrder(order)
}

async function event(env, body) {
  if (!env.WOMPI_EVENTS_SECRET) throw new OrderError('Eventos no configurados', 503)
  const sig = body?.signature
  if (!sig?.checksum || !Array.isArray(sig.properties)) throw new OrderError('Firma no válida', 401)
  const values = sig.properties.map((p) => p.split('.').reduce((o, k) => o?.[k], body.data))
  const expected = await sha256(values.join('') + body.timestamp + env.WOMPI_EVENTS_SECRET)
  if (expected !== String(sig.checksum).toLowerCase()) throw new OrderError('Firma no válida', 401)
  const tx = body.data?.transaction
  if (body.event !== 'transaction.updated' || !tx?.reference) return { ok: true }
  const order = await env.DB.prepare('SELECT * FROM orders WHERE reference=?').bind(tx.reference).first()
  if (order) await settle(env, order, tx)
  return { ok: true }
}

export async function listOrders(env) {
  await ensureSchema(env)
  const { results } = await env.DB.prepare('SELECT * FROM orders ORDER BY created_at DESC LIMIT 200').all()
  return results.map((o) => ({ ...publicOrder(o), buyer: JSON.parse(o.buyer), transactionId: o.transaction_id, paymentMethod: o.payment_method }))
}

// Panel: mueve un pedido pagado de etapa. Al marcarlo enviado (o corregir la guía)
// y al marcarlo entregado, el cliente recibe un correo.
export async function updateFulfillment(env, ref, body) {
  await ensureSchema(env)
  const order = await env.DB.prepare('SELECT * FROM orders WHERE reference=?').bind(ref).first()
  if (!order) throw new OrderError('Pedido no encontrado', 404)
  if (order.status !== 'APPROVED') throw new OrderError('Solo los pedidos pagados se pueden enviar')
  const stage = body?.stage
  const now = new Date().toISOString()
  let mail = null
  let sets
  if (stage === '' || stage === 'produccion') {
    sets = { stage }
  } else if (stage === 'enviado') {
    const carrier = body.carrier
    if (!CARRIERS[carrier]) throw new OrderError('Escoge la transportadora')
    const carrierName = carrier === 'otra' ? field(body.carrierName, 'Nombre de la transportadora', 60) : null
    const tracking = field(String(body.tracking ?? '').replace(/\s+/g, ''), 'Número de guía', 40, /^[A-Za-z0-9-]+$/)
    sets = { stage, carrier, carrier_name: carrierName, tracking, shipped_at: order.shipped_at || now }
    // Solo se avisa si es nuevo o si cambió la guía (para corregir un error).
    if (order.stage !== 'enviado' || order.tracking !== tracking || order.carrier !== carrier) mail = 'enviado'
  } else if (stage === 'entregado') {
    if (!order.tracking) throw new OrderError('Primero marca el pedido como enviado con su guía')
    sets = { stage, delivered_at: order.delivered_at || now }
    if (order.stage !== 'entregado') mail = 'entregado'
  } else {
    throw new OrderError('Etapa no válida')
  }
  const cols = Object.keys(sets)
  await env.DB.prepare(`UPDATE orders SET ${cols.map((c) => c + '=?').join(',')}, updated_at=? WHERE reference=?`)
    .bind(...cols.map((c) => sets[c]), now, ref).run()
  const updated = { ...order, ...sets }
  let emailed = false
  let emailError = null
  if (mail) {
    try {
      emailed = await (mail === 'enviado' ? sendShippedEmail : sendDeliveredEmail)(env, updated)
    } catch (err) {
      console.error('Correo de seguimiento falló', err)
      emailError = String(err?.message || err).slice(0, 200)
    }
  }
  return { ...publicOrder(updated), buyer: JSON.parse(updated.buyer), emailed, emailError }
}

export async function handleOrders(request, env, url, readJson, json, currentCustomer) {
  await ensureSchema(env)
  const { pathname } = url
  const { method } = request
  if (pathname === '/api/pedidos' && method === 'POST') {
    if (request.headers.get('Origin') !== url.origin) throw new OrderError('Origen no permitido', 403)
    const customer = await currentCustomer(request, env)
    if (!customer) throw new OrderError('Ingresa a tu cuenta para comprar', 401)
    return json(await create(request, env, url, await readJson(request), customer), 201)
  }
  const m = pathname.match(/^\/api\/pedidos\/(C121-[A-Z0-9-]{6,40})$/)
  if (m && method === 'GET') return json(await status(env, m[1], url.searchParams.get('id')))
  if (pathname === '/api/wompi/eventos' && method === 'POST') return json(await event(env, await readJson(request)))
  throw new OrderError('No encontrado', 404)
}
