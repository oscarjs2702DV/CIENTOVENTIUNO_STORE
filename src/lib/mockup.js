// Dibuja el mock-up de "Diseña la tuya" en un <canvas>, todo en el navegador.
// La imagen del cliente se ajusta a cada zona sin deformarse y toma la luz de la
// tela (pliegues y sombras), así se ve estampada y no pegada encima.
import { GARMENTS, PHOTO_W, PHOTO_H, ZONES, basePhoto } from '../data/disena'

const MAX_SIDE = 1500

export function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.decoding = 'async'
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('No se pudo abrir la imagen'))
    img.src = src
  })
}

const baseCache = new Map()
export function loadBase(garment, color, side) {
  const src = basePhoto(garment, color, side)
  if (!baseCache.has(src)) {
    const p = loadImage(src)
    p.catch(() => baseCache.delete(src))
    baseCache.set(src, p)
  }
  return baseCache.get(src)
}

function canvas(w, h) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return c
}

// Lee el archivo, lo reduce a máximo 1500 px, quita el fondo blanco si se pide
// y recorta los bordes vacíos (para que el diseño llene bien la zona).
export async function prepareDesign(file, removeWhite) {
  const url = URL.createObjectURL(file)
  let img
  try { img = await loadImage(url) } finally { URL.revokeObjectURL(url) }
  const k = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight))
  const w = Math.max(1, Math.round(img.naturalWidth * k))
  const h = Math.max(1, Math.round(img.naturalHeight * k))
  const c = canvas(w, h)
  const ctx = c.getContext('2d', { willReadFrequently: true })
  ctx.drawImage(img, 0, 0, w, h)
  const data = ctx.getImageData(0, 0, w, h)
  const px = data.data
  if (removeWhite) {
    for (let i = 0; i < px.length; i += 4) {
      const mn = Math.min(px[i], px[i + 1], px[i + 2])
      const mx = Math.max(px[i], px[i + 1], px[i + 2])
      // Blanco y casi blanco (poco color) se vuelve transparente, con borde suave.
      if (mx - mn < 30 && mn > 215) px[i + 3] = Math.round(px[i + 3] * Math.max(0, (245 - mn) / 30))
    }
  }
  // Recorte de lo transparente alrededor.
  let x0 = w, y0 = h, x1 = -1, y1 = -1
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (px[(y * w + x) * 4 + 3] > 12) {
        if (x < x0) x0 = x
        if (x > x1) x1 = x
        if (y < y0) y0 = y
        if (y > y1) y1 = y
      }
    }
  }
  if (x1 < 0) throw new Error('La imagen quedó vacía. Prueba sin "Quitar fondo blanco".')
  ctx.putImageData(data, 0, 0)
  const out = canvas(x1 - x0 + 1, y1 - y0 + 1)
  out.getContext('2d').drawImage(c, x0, y0, out.width, out.height, 0, 0, out.width, out.height)
  return out
}

// Estampa el diseño en una zona: lo encaja sin deformar, lo gira y le pasa la luz de la tela.
function stamp(ctx, base, design, z) {
  const k = Math.min(z.w / design.width, z.h / design.height)
  const dw = design.width * k
  const dh = design.height * k
  // Capa del diseño ya girado, del tamaño de la foto.
  const layer = canvas(PHOTO_W, PHOTO_H)
  const l = layer.getContext('2d', { willReadFrequently: true })
  l.imageSmoothingQuality = 'high'
  l.translate(z.cx, z.cy)
  l.rotate((z.rot * Math.PI) / 180)
  l.drawImage(design, -dw / 2, -dh / 2, dw, dh)
  // Caja que cubre la zona girada.
  const r = Math.ceil(Math.hypot(z.w, z.h) / 2) + 2
  const bx = Math.max(0, Math.floor(z.cx - r))
  const by = Math.max(0, Math.floor(z.cy - r))
  const bw = Math.min(PHOTO_W, Math.ceil(z.cx + r)) - bx
  const bh = Math.min(PHOTO_H, Math.ceil(z.cy + r)) - by
  const top = l.getImageData(bx, by, bw, bh)
  const bottom = base.getImageData(bx, by, bw, bh)
  const t = top.data
  const b = bottom.data
  // Luz promedio de la tela en la zona: cada píxel se aclara u oscurece según su luz.
  let sum = 0
  let n = 0
  for (let i = 0; i < b.length; i += 4) {
    if (t[i + 3] > 0) { sum += 0.299 * b[i] + 0.587 * b[i + 1] + 0.114 * b[i + 2]; n++ }
  }
  const mean = Math.max(n ? sum / n : 128, 8)
  for (let i = 0; i < t.length; i += 4) {
    const a = t[i + 3] / 255
    if (!a) continue
    const lum = 0.299 * b[i] + 0.587 * b[i + 1] + 0.114 * b[i + 2]
    const shade = Math.min(1.25, Math.max(0.55, lum / mean))
    const ink = a * 0.97
    for (let c = 0; c < 3; c++) {
      const v = Math.min(255, t[i + c] * shade)
      b[i + c] = Math.round(b[i + c] * (1 - ink) + v * ink)
    }
  }
  base.putImageData(bottom, bx, by)
}

// Devuelve un canvas de 928x1152 con la prenda y el diseño en las zonas elegidas de ese lado.
// designs: { [zona]: canvas } con la imagen que va en cada zona (las zonas sin imagen quedan lisas).
export async function renderSide(garment, color, side, designs, zones) {
  const base = await loadBase(garment, color, side)
  const c = canvas(PHOTO_W, PHOTO_H)
  const ctx = c.getContext('2d', { willReadFrequently: true })
  ctx.drawImage(base, 0, 0, PHOTO_W, PHOTO_H)
  for (const zone of ZONES) {
    const design = designs?.[zone.id]
    if (design && zone.side === side && zones.includes(zone.id)) stamp(ctx, ctx, design, GARMENTS[garment].zones[zone.id])
  }
  return c
}

export const toBlob = (c, type = 'image/webp', quality = 0.88) =>
  new Promise((resolve, reject) => c.toBlob((b) => (b ? resolve(b) : reject(new Error('No se pudo crear la imagen'))), type, quality))

// Frente y espalda en una sola imagen (para descargar o mandar por WhatsApp).
export function sideBySide(front, back) {
  const c = canvas(PHOTO_W * 2, PHOTO_H)
  const ctx = c.getContext('2d')
  ctx.drawImage(front, 0, 0)
  ctx.drawImage(back, PHOTO_W, 0)
  return c
}
