// "Diseña la tuya": guarda la imagen del cliente y sus dos mock-ups.
// - POST /api/disenos  (cliente con sesión) recibe original, frente y espalda; devuelve { designId }.
// Las imágenes quedan en el KV de fotos y se ven en /img/diseno-<id>-original.png, -frente.webp y -espalda.webp.
// El registro diseno-<id>-info (sin extensión, no se publica) dice de qué cliente es.

import { OrderError } from './orders.js'

const MAX_TOTAL = 6 * 1024 * 1024
const LIMITS = { original: 4 * 1024 * 1024, frente: 1536 * 1024, espalda: 1536 * 1024 }
const NAMES = { original: 'original.png', frente: 'frente.webp', espalda: 'espalda.webp' }
const PER_DAY = 20
const KEEP_DAYS = 400 // los diseños se guardan un poco más de un año

export const DESIGN_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/
export const designImage = (id, part) => `/img/diseno-${id}-${NAMES[part]}`

// Tipo real según los primeros bytes (no se confía en lo que diga el navegador).
function sniff(buf) {
  const b = new Uint8Array(buf.slice(0, 12))
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return 'image/png'
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg'
  const ascii = String.fromCharCode(...b)
  if (ascii.startsWith('RIFF') && ascii.slice(8, 12) === 'WEBP') return 'image/webp'
  return null
}

// El diseño existe y es de este cliente.
export async function designOwnedBy(env, id, customerId) {
  if (!DESIGN_ID.test(String(id))) return false
  const info = await env.FOTOS.get(`diseno-${id}-info`, 'json')
  return info?.customer === customerId
}

export async function handleDesigns(request, env, url, json, currentCustomer) {
  if (url.pathname !== '/api/disenos' || request.method !== 'POST') throw new OrderError('No encontrado', 404)
  if (request.headers.get('Origin') !== url.origin) throw new OrderError('Origen no permitido', 403)
  const customer = await currentCustomer(request, env)
  if (!customer) throw new OrderError('Ingresa a tu cuenta para guardar tu diseño', 401)
  if (env.CUSTOMER_LIMIT) {
    const { success } = await env.CUSTOMER_LIMIT.limit({ key: 'diseno:' + customer.id })
    if (!success) throw new OrderError('Demasiados intentos. Espera un minuto.', 429)
  }
  const day = new Date().toISOString().slice(0, 10)
  const countKey = `disenos-dia-${customer.id}-${day}`
  const count = Number(await env.FOTOS.get(countKey)) || 0
  if (count >= PER_DAY) throw new OrderError('Llegaste al límite de diseños por hoy. Escríbenos por WhatsApp y te ayudamos.', 429)
  if (Number(request.headers.get('Content-Length') || 0) > MAX_TOTAL) throw new OrderError('Las imágenes pesan demasiado', 413)

  let form
  try { form = await request.formData() } catch { throw new OrderError('Datos no válidos') }
  const parts = {}
  for (const part of Object.keys(LIMITS)) {
    const f = form.get(part)
    if (!f || typeof f === 'string') throw new OrderError('Falta una imagen del diseño')
    const data = await f.arrayBuffer()
    if (!data.byteLength || data.byteLength > LIMITS[part]) throw new OrderError('Una imagen del diseño pesa demasiado', 413)
    const type = sniff(data)
    if (!type) throw new OrderError('Formato de imagen no permitido')
    parts[part] = { data, type }
  }

  const id = crypto.randomUUID()
  const ttl = { expirationTtl: KEEP_DAYS * 86400 }
  await Promise.all([
    ...Object.entries(parts).map(([part, { data, type }]) =>
      env.FOTOS.put(`diseno-${id}-${NAMES[part]}`, data, { ...ttl, metadata: { type } })),
    env.FOTOS.put(`diseno-${id}-info`, JSON.stringify({ customer: customer.id, createdAt: new Date().toISOString() }), ttl),
    env.FOTOS.put(countKey, String(count + 1), { expirationTtl: 2 * 86400 }),
  ])
  return json({ designId: id }, 201)
}
