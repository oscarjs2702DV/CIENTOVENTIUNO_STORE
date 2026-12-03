// "Diseña la tuya": prendas, zonas de estampado y precios.
// Lo usan la página (para dibujar y mostrar el precio) y el servidor (para cobrar),
// así el precio que se ve y el que se cobra siempre son el mismo.

// Envío incluido en cada prenda personalizada (el envío del pedido sale "Gratis").
export const DESIGN_BASE = 10000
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

export const GARMENTS = {
  camiseta: {
    label: 'Camiseta oversize',
    productId: 'dcf80d3f-9d9b-4e22-8f90-11de0099220f',
    colors: ['blanco', 'lila', 'azul', 'negro', 'beige', 'rojo', 'cafe'],
    zones: {
      centro: { cx: 465, cy: 600, w: 230, h: 230, rot: 0 },
      corazon: { cx: 572, cy: 438, w: 78, h: 78, rot: 0 },
      manga: { cx: 748, cy: 452, w: 62, h: 62, rot: 22 },
      abajo: { cx: 300, cy: 808, w: 76, h: 76, rot: 0 },
      espalda: { cx: 465, cy: 560, w: 340, h: 380, rot: 0 },
    },
  },
  buzo: {
    label: 'Buso de algodón perchado',
    productId: 'a23f50f9-e104-488d-a27c-fb71887bdb03',
    colors: ['azul', 'lila', 'negro', 'beige', 'rojo', 'cafe'],
    zones: {
      centro: { cx: 460, cy: 530, w: 230, h: 220, rot: 0 },
      corazon: { cx: 568, cy: 372, w: 76, h: 76, rot: 0 },
      manga: { cx: 758, cy: 420, w: 56, h: 56, rot: 6 },
      abajo: { cx: 282, cy: 795, w: 72, h: 72, rot: 0 },
      espalda: { cx: 460, cy: 500, w: 340, h: 380, rot: 0 },
    },
  },
  hoodie: {
    label: 'Hoodie',
    productId: 'e4e5acfa-02e8-47d4-9b12-0e03511c470f',
    colors: ['lila', 'negro', 'beige', 'rojo', 'cafe'],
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
export const TINTS_3D = {
  blanco: '#f2f2f2', lila: '#b9a4d6', azul: '#1e2a4a', negro: '#141414', beige: '#d9c7a7', rojo: '#8e1b1b', cafe: '#5a3a26',
}

// Nombre del color en la tienda ("AZÚL OSCURO", "CAFÉ") → clave de la foto base ("azul", "cafe").
export function colorKey(colorName) {
  const s = String(colorName || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
  return ['blanco', 'lila', 'azul', 'negro', 'beige', 'rojo', 'cafe'].find((k) => s.includes(k)) || null
}

export const basePhoto = (garment, color, side) => `/disena/${garment}-${color}-${side}.webp`

export const garmentByProduct = (productId) =>
  Object.keys(GARMENTS).find((g) => GARMENTS[g].productId === productId) || null

// Precio de una prenda personalizada (sin contar la cantidad).
export function designPrice(basePrice, zones) {
  const z = ZONES.filter((x) => zones.includes(x.id))
  return basePrice + DESIGN_BASE + z.reduce((s, x) => s + x.price, 0)
}

export const zoneLabels = (zones) => ZONES.filter((z) => zones.includes(z.id)).map((z) => z.label)
