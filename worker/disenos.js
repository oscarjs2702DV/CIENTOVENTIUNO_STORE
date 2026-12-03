// "Diseña la tuya": guarda la imagen del cliente y sus dos mock-ups.
// - POST /api/disenos  (cliente con sesión) recibe frente, espalda y las imágenes del cliente:
//   original (la principal, que usan las zonas sin imagen propia) y original-<zona> (la imagen propia
//   de esa zona). Se necesita al menos una. Devuelve { designId }.
// Las imágenes quedan en el KV de fotos y se ven en /img/diseno-<id>-original.png, -original-<zona>.png,
// -frente.webp y -espalda.webp.
// El registro diseno-<id>-info (sin extensión, no se publica) dice de qué cliente es, si hay imagen
// principal (main) y qué zonas tienen imagen propia (own).

import { OrderError } from './orders.js'
import { ZONE_IDS } from '../src/data/disena.js'

const MAX_TOTAL = 24 * 1024 * 1024
const ORIGINAL_MAX = 4 * 1024 * 1024
const MOCKUP_MAX = 1536 * 1024
const NAMES = {
  original: 'original.png', frente: 'frente.webp', espalda: 'espalda.webp',
  ...Object.fromEntries(ZONE_IDS.map((z) => [`original-${z}`, `original-${z}.png`])),
}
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

// Datos guardados del diseño ({ customer, main, own }) o null si no existe.
export async function designInfo(env, id) {
  if (!DESIGN_ID.test(String(id))) return null
  return env.FOTOS.get(`diseno-${id}-info`, 'json')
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
  for (const part of Object.keys(NAMES)) {
    const f = form.get(part)
    const optional = part.startsWith('original')
    if (!f && optional) continue
    if (!f || typeof f === 'string') throw new OrderError('Falta una imagen del diseño')
    const data = await f.arrayBuffer()
    if (!data.byteLength || data.byteLength > (optional ? ORIGINAL_MAX : MOCKUP_MAX)) throw new OrderError('Una imagen del diseño pesa demasiado', 413)
    const type = sniff(data)
    if (!type) throw new OrderError('Formato de imagen no permitido')
    parts[part] = { data, type }
  }

  const own = ZONE_IDS.filter((z) => parts[`original-${z}`])
  if (!parts.original && !own.length) throw new OrderError('Falta la imagen de tu diseño')

  const id = crypto.randomUUID()
  const ttl = { expirationTtl: KEEP_DAYS * 86400 }
  await Promise.all([
    ...Object.entries(parts).map(([part, { data, type }]) =>
      env.FOTOS.put(`diseno-${id}-${NAMES[part]}`, data, { ...ttl, metadata: { type } })),
    env.FOTOS.put(`diseno-${id}-info`, JSON.stringify({ customer: customer.id, main: !!parts.original, own, createdAt: new Date().toISOString() }), ttl),
    env.FOTOS.put(countKey, String(count + 1), { expirationTtl: 2 * 86400 }),
  ])
  return json({ designId: id }, 201)
}
