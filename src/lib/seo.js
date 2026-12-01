// Direcciones de producto para Google (/producto/<nombre>) y título de la
// pestaña. Lo usan la tienda y el Worker.
export const HOME_TITLE = 'CIENTOVENTIUNO | Hoodies, busos y camisetas streetwear en Colombia'

// "Buso Algodón Perchado" → "buso-algodon-perchado"
export function slugify(name) {
  return String(name || '')
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
    .slice(0, 80) || 'producto'
}

export const productPath = (p) => `/producto/${p.slug || slugify(p.name)}`
