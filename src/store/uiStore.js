import { create } from 'zustand'
import { findCategory } from '../data/categorias.js'
import { PAGES } from '../data/info.js'

// La administración vive en /admin (sin botón en la tienda) y cada producto
// en /producto/<nombre> para que Google lo encuentre; el resto usa rutas con #.
function readHash() {
  const path = window.location.pathname.replace(/\/+$/, '')
  const hash = window.location.hash.replace(/^#/, '')
  if (path === '/admin') return { view: 'admin', selectedProductId: null }
  // Wompi devuelve al cliente a /?pedido=<referencia>&id=<transacción>.
  const params = new URLSearchParams(window.location.search)
  if (params.get('pedido')) {
    return { view: 'pedido', selectedProductId: null, order: { ref: params.get('pedido'), txId: params.get('id') } }
  }
  if (hash === '/pago') return { view: 'pago', selectedProductId: null }
  if (hash === '/cuenta') return { view: 'cuenta', selectedProductId: null }
  if (hash === '/disena') return { view: 'disena', selectedProductId: null }
  if (hash.startsWith('/info/')) return { view: 'info', selectedProductId: null, infoSlug: hash.slice(6) }
  if (hash.startsWith('/product/')) {
    const id = hash.replace('/product/', '')
    return { view: 'product', selectedProductId: id }
  }
  const producto = path.match(/^\/producto\/([^/]+)$/)
  if (producto) return { view: 'product', selectedProductId: producto[1] }
  // Páginas por tipo de prenda: /hoodies, /busos, /camisetas, /ropa-personalizada.
  // Páginas de información con dirección propia: /envios, /devoluciones...
  if (PAGES[path.slice(1)]) return { view: 'info', selectedProductId: null, infoSlug: path.slice(1) }
  if (findCategory(path.slice(1))) return { view: 'categoria', selectedProductId: null, category: path.slice(1) }
  return { view: 'store', selectedProductId: null }
}

function writeHash(view, selectedProductId, slug) {
  let url = '/'
  if (view === 'admin') url = '/admin'
  else if (view === 'cuenta') url = '/#/cuenta'
  else if (view === 'pago') url = '/#/pago'
  else if (view === 'disena') url = '/#/disena'
  else if (view === 'pedido') return
  else if (view === 'info') url = `/${selectedProductId}`
  else if (view === 'categoria') url = `/${selectedProductId}`
  else if (view === 'product' && selectedProductId) url = `/producto/${encodeURIComponent(slug || selectedProductId)}`
  const { pathname, search, hash } = window.location
  if (pathname + search + hash === url) return
  // Cada pantalla es una entrada del historial: el botón "atrás" (también el
  // del mouse) vuelve dentro de la tienda. Se guarda dónde estaba la página
  // para regresar a ese mismo punto.
  const { history } = window
  history.replaceState({ ...(history.state || {}), y: window.scrollY }, '')
  history.pushState({ p: 1 }, '', url)
}

// Vuelve a la posición guardada cuando ya se pintó la pantalla.
function restoreScroll(y) {
  let tries = 0
  const go = () => {
    window.scrollTo({ top: y, behavior: 'instant' })
    if (Math.abs(window.scrollY - y) > 2 && tries++ < 20) setTimeout(go, 50)
  }
  requestAnimationFrame(go)
}

const initial = readHash()

export const useUI = create((set, get) => ({
  view: initial.view,
  selectedProductId: initial.selectedProductId,
  infoSlug: initial.infoSlug || null,
  category: initial.category || null,
  order: initial.order || null,

  // Color con el que se abre el producto (el que se eligió en la tarjeta).
  initialVariant: 0,
  openProduct: (id, variant = 0, slug = null) => {
    set({ view: 'product', selectedProductId: id, initialVariant: Number.isInteger(variant) ? variant : 0 })
    writeHash('product', id, slug)
    window.scrollTo({ top: 0, behavior: 'instant' })
  },
  goInfo: (slug) => {
    set({ view: 'info', selectedProductId: null, infoSlug: slug })
    writeHash('info', slug)
    window.scrollTo({ top: 0, behavior: 'instant' })
  },
  goCategory: (slug) => {
    set({ view: 'categoria', selectedProductId: null, category: slug })
    writeHash('categoria', slug)
    window.scrollTo({ top: 0, behavior: 'instant' })
  },
  backToStore: () => {
    set({ view: 'store', selectedProductId: null })
    writeHash('store', null)
    window.scrollTo({ top: 0, behavior: 'instant' })
  },
  goAdmin: () => {
    set({ view: 'admin' })
    writeHash('admin', null)
    window.scrollTo({ top: 0, behavior: 'instant' })
  },
  // Ir a ingresar y, al terminar, volver a donde estaba (sirve también al volver de Google).
  goLogin: () => {
    try { sessionStorage.setItem('c121-volver', window.location.pathname + window.location.hash) } catch { /* sin almacenamiento */ }
    get().goAccount()
  },
  goAccount: () => {
    set({ view: 'cuenta', selectedProductId: null })
    writeHash('cuenta', null)
    window.scrollTo({ top: 0, behavior: 'instant' })
  },
  goDesign: () => {
    set({ view: 'disena', selectedProductId: null })
    writeHash('disena', null)
    window.scrollTo({ top: 0, behavior: 'instant' })
  },
  goCheckout: () => {
    set({ view: 'pago', selectedProductId: null })
    writeHash('pago', null)
    window.scrollTo({ top: 0, behavior: 'instant' })
  },
  // "Volver" de la pantalla: si se llegó desde la tienda, usa el historial
  // para quedar donde estaba; si se entró directo, va al inicio.
  goBack: () => {
    if (window.history.state?.p) window.history.back()
    else get().backToStore()
  },
  syncFromHash: () => {
    const { view, selectedProductId, infoSlug = null, order = null, category = null } = readHash()
    set({ view, selectedProductId, infoSlug, order, category })
  },
}))

if (typeof window !== 'undefined') {
  if ('scrollRestoration' in window.history) window.history.scrollRestoration = 'manual'
  window.addEventListener('hashchange', () => useUI.getState().syncFromHash())
  window.addEventListener('popstate', (e) => {
    useUI.getState().syncFromHash()
    restoreScroll(e.state?.y || 0)
  })
}
