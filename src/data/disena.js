// "Diseña la tuya": prendas, zonas de estampado y precios.
// Lo usan la página (para dibujar y mostrar el precio) y el servidor (para cobrar),
// así el precio que se ve y el que se cobra siempre son el mismo.

// Envío de cada prenda personalizada: gratis si la prenda con sus ubicaciones pasa de
// DESIGN_FREE_FROM; si no, se suma DESIGN_SHIPPING a su precio (el envío del pedido sale "Gratis").
export const DESIGN_FREE_FROM = 70000
export const DESIGN_SHIPPING = 12000
export const ZONE_SMALL = 6000
export const ZONE_BACK = 12000

// Medidas de las fotos base (public/disena/<prenda>-<color>-frente|espalda.webp).
export const PHOTO_W = 928
export const PHOTO_H = 1152

// Zonas en píxeles de la foto: centro (cx, cy), caja máxima (w, h) y giro en grados.
// "corazon" es el pecho izquierdo de quien la lleva: en la foto de frente queda a la derecha.
// "manga" es la manga izquierda de quien la lleva (derecha en la foto de frente).
export const ZONES = [
  { id: 'centro', label: 'Frente centro', sub: 'Grande, en el pecho', side: 'frente', price: ZONE_SMALL },
  { id: 'corazon', label: 'Corazón', sub: 'Pequeño, al lado izquierdo', side: 'frente', price: ZONE_SMALL },
  { id: 'manga', label: 'Manga', sub: 'En la manga izquierda', side: 'frente', price: ZONE_SMALL },
  { id: 'abajo', label: 'Abajo a la izquierda', sub: 'Pequeño, cerca al borde', side: 'frente', price: ZONE_SMALL },
  { id: 'espalda', label: 'Espalda grande', sub: 'Toda la espalda', side: 'espalda', price: ZONE_BACK },
]
export const ZONE_IDS = ZONES.map((z) => z.id)

// Colores para personalizar (iguales en las 4 prendas). name = como se ve en la tienda,
// hex = muestra del círculo, tint = color con que se tiñe la tela en 3D.
// match: palabras que reconocen el color en el nombre de la tienda (se revisan en este orden).
export const COLORS = [
  { key: 'blanco', name: 'BLANCO', hex: '#f2f0ee', tint: '#f2f2f2', match: ['blanco'] },
  { key: 'crema', name: 'CREMA', hex: '#fffdd0', tint: '#fffdd0', match: ['crema'] },
  { key: 'amarillo', name: 'AMARILLO', hex: '#ffca42', tint: '#ffca42', match: ['amarillo'] },
  { key: 'beige', name: 'BEIGE', hex: '#ccb9a0', tint: '#d9c7a7', match: ['beige'] },
  { key: 'lila', name: 'LILA', hex: '#8e7497', tint: '#b9a4d6', match: ['lila'] },
  { key: 'aguamarina', name: 'AGUAMARINA', hex: '#adf7f7', tint: '#adf7f7', match: ['aguamarina'] },
  { key: 'cielo', name: 'AZUL CIELO', hex: '#8ad8ff', tint: '#8ad8ff', match: ['cielo'] },
  { key: 'azul', name: 'AZUL OSCURO', hex: '#003461', tint: '#1e2a4a', match: ['azul'] },
  { key: 'verde', name: 'VERDE BOSQUE', hex: '#193d12', tint: '#193d12', match: ['verde'] },
  { key: 'rojo', name: 'ROJO', hex: '#a72b2c', tint: '#8e1b1b', match: ['rojo'] },
  { key: 'vinotinto', name: 'VINOTINTO', hex: '#630e0e', tint: '#630e0e', match: ['vinotinto', 'vino'] },
  { key: 'cafe', name: 'CAFÉ', hex: '#664733', tint: '#5a3a26', match: ['cafe'] },
  { key: 'negro', name: 'NEGRO', hex: '#292a2c', tint: '#141414', match: ['negro'] },
]
export const COLOR_KEYS = COLORS.map((c) => c.key)

export const GARMENTS = {
  camiseta: {
    label: 'Camiseta oversize',
    productId: 'dcf80d3f-9d9b-4e22-8f90-11de0099220f',
    colors: COLOR_KEYS,
    zones: {
      centro: { cx: 465, cy: 505, w: 230, h: 230, rot: 0 },
      corazon: { cx: 566, cy: 328, w: 72, h: 72, rot: 0 },
      manga: { cx: 785, cy: 432, w: 60, h: 60, rot: 25 },
      abajo: { cx: 300, cy: 850, w: 72, h: 72, rot: 0 },
      espalda: { cx: 465, cy: 520, w: 340, h: 380, rot: 0 },
    },
  },
  basica: {
    label: 'Camiseta básica',
    productId: '454b4022-020c-475a-99dd-e97bee381fb5',
    colors: COLOR_KEYS,
    zones: {
      centro: { cx: 465, cy: 475, w: 210, h: 210, rot: 0 },
      corazon: { cx: 562, cy: 314, w: 66, h: 66, rot: 0 },
      manga: { cx: 772, cy: 392, w: 56, h: 56, rot: 30 },
      abajo: { cx: 305, cy: 860, w: 66, h: 66, rot: 0 },
      espalda: { cx: 465, cy: 500, w: 320, h: 360, rot: 0 },
    },
  },
  buzo: {
    label: 'Buso de algodón perchado',
    productId: 'a23f50f9-e104-488d-a27c-fb71887bdb03',
    colors: COLOR_KEYS,
    zones: {
      centro: { cx: 460, cy: 485, w: 220, h: 210, rot: 0 },
      corazon: { cx: 566, cy: 345, w: 70, h: 70, rot: 0 },
      manga: { cx: 748, cy: 420, w: 54, h: 54, rot: 8 },
      abajo: { cx: 290, cy: 820, w: 66, h: 66, rot: 0 },
      espalda: { cx: 460, cy: 500, w: 340, h: 380, rot: 0 },
    },
  },
  hoodie: {
    label: 'Hoodie',
    productId: 'e4e5acfa-02e8-47d4-9b12-0e03511c470f',
    colors: COLOR_KEYS,
    zones: {
      centro: { cx: 465, cy: 565, w: 210, h: 190, rot: 0 },
      corazon: { cx: 592, cy: 420, w: 72, h: 72, rot: 0 },
      manga: { cx: 748, cy: 480, w: 54, h: 54, rot: 7 },
      abajo: { cx: 284, cy: 858, w: 56, h: 56, rot: 0 },
      espalda: { cx: 465, cy: 610, w: 330, h: 340, rot: 0 },
    },
  },
}

// Vista 3D. Modelos en public/disena/3d/. El brillo de la tela se mide solo al cargar
// (meanL queda de respaldo).
// Zonas: [cx (fracción del ancho, + = derecha en la vista de frente), cy (fracción del alto
// desde arriba; negativa = desde abajo), ancho (fracción del ancho)]. En la manga, cx se
// calcula solo con el centro real de la manga.
export const MODELS_3D = {
  camiseta: {
    url: '/disena/3d/camiseta.glb',
    meanL: 0.026,
    zones: {
      centro: [0, 0.41, 0.26],
      corazon: [0.12, 0.245, 0.08],
      manga: [0, 0.41, 0.065],
      abajo: [-0.14, -0.16, 0.08],
      espalda: [0, 0.40, 0.34],
    },
  },
  basica: {
    url: '/disena/3d/basica.glb',
    zones: {
      centro: [0, 0.41, 0.26],
      corazon: [0.12, 0.245, 0.08],
      manga: [0, 0.41, 0.065],
      abajo: [-0.14, -0.16, 0.08],
      espalda: [0, 0.40, 0.34],
    },
  },
  buzo: {
    url: '/disena/3d/buzo.glb',
    zones: {
      centro: [0, 0.40, 0.26],
      corazon: [0.12, 0.245, 0.08],
      manga: [0, 0.41, 0.065],
      abajo: [-0.14, -0.21, 0.08],
      espalda: [0, 0.40, 0.34],
    },
  },
  hoodie: {
    url: '/disena/3d/hoodie.glb',
    zones: {
      centro: [0, 0.42, 0.24],
      corazon: [0.12, 0.30, 0.08],
      manga: [0, 0.41, 0.065],
      abajo: [-0.14, -0.21, 0.08],
      espalda: [0, 0.43, 0.34],
    },
  },
}
// Color con que se tiñe la tela en 3D, por clave de color.
export const TINTS_3D = Object.fromEntries(COLORS.map((c) => [c.key, c.tint]))

// Nombre del color en la tienda ("AZÚL OSCURO", "AZUL CIELO", "CAFÉ") → clave ("azul", "cielo", "cafe").
// Cielo va antes que azul en COLORS, así "AZUL CIELO" no se confunde con el azul oscuro.
export function colorKey(colorName) {
  const s = String(colorName || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
  return COLORS.find((c) => c.match.some((m) => s.includes(m)))?.key || null
}
export const colorByKey = (key) => COLORS.find((c) => c.key === key) || null

export const basePhoto = (garment, color, side) => `/disena/${garment}-${color}-${side}.webp`

export const garmentByProduct = (productId) =>
  Object.keys(GARMENTS).find((g) => GARMENTS[g].productId === productId) || null

// Precio de una prenda personalizada (sin contar la cantidad):
// prenda + ubicaciones, y el envío solo si eso no pasa de DESIGN_FREE_FROM.
export function designBreakdown(basePrice, zones) {
  const z = ZONES.filter((x) => zones.includes(x.id))
  const subtotal = basePrice + z.reduce((s, x) => s + x.price, 0)
  const shipping = subtotal > DESIGN_FREE_FROM ? 0 : DESIGN_SHIPPING
  return { subtotal, shipping, total: subtotal + shipping }
}
export const designPrice = (basePrice, zones) => designBreakdown(basePrice, zones).total

export const zoneLabels = (zones) => ZONES.filter((z) => zones.includes(z.id)).map((z) => z.label)
