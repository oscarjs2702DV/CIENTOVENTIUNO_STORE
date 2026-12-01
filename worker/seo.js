// Páginas de producto para Google: /producto/<nombre> entrega la tienda con
// el título, la descripción y los datos del producto ya escritos, y
// /sitemap.xml lista todas las prendas que hay en la base de datos.
import { productPath, slugify } from '../src/lib/seo.js'

const SITE = 'https://cientoventiuno.com.de'

const productRows = async (env) =>
  (await env.DB.prepare('SELECT id,name,category,description,material,price,stock,variants FROM products ORDER BY created_at DESC').all()).results

const imagesOf = (row) => {
  try { return JSON.parse(row.variants).flatMap((v) => v.images || []) } catch { return [] }
}

// Corta en una palabra completa para que Google no la deje a medias.
function clip(text, max) {
  const t = text.replace(/\s+/g, ' ').trim()
  if (t.length <= max) return t
  return t.slice(0, t.lastIndexOf(' ', max - 1)).replace(/[\s.,;:·-]+$/, '') + '…'
}

function meta(row) {
  const url = SITE + productPath(row)
  const images = imagesOf(row).slice(0, 6).map((i) => SITE + i)
  const title = `${row.name} · Streetwear hecho en Colombia | CIENTOVENTIUNO`
  const description = clip(`${row.name} CIENTOVENTIUNO, ropa streetwear hecha en Bogotá. ${row.material} Envíos a toda Colombia.`, 160)
  const data = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: row.name,
    description: clip(row.description || description, 500),
    image: images,
    sku: row.id,
    category: row.category,
    brand: { '@type': 'Brand', name: 'CIENTOVENTIUNO' },
    offers: {
      '@type': 'Offer',
      url,
      price: row.price,
      priceCurrency: 'COP',
      itemCondition: 'https://schema.org/NewCondition',
      availability: row.stock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
      seller: { '@type': 'Organization', name: 'CIENTOVENTIUNO' },
    },
  }
  return { url, title, description, image: images[0], data }
}

const setContent = (value) => ({ element: (el) => el.setAttribute('content', value) })

export async function productPage(request, env, url, slug) {
  const rows = await productRows(env)
  const row = rows.find((r) => slugify(r.name) === slug) || rows.find((r) => r.id === slug)
  const shell = await env.ASSETS.fetch(new Request(new URL('/', url), request))

  if (!row) {
    const page = new Response(shell.body, { status: 404, headers: shell.headers })
    page.headers.set('X-Robots-Tag', 'noindex')
    return page
  }
  // Enlaces antiguos (con el código del producto) van a la dirección con el nombre.
  const path = productPath(row)
  if (url.pathname !== path) return Response.redirect(new URL(path, url).toString(), 301)

  const m = meta(row)
  const json = JSON.stringify(m.data).replace(/</g, '\\u003c')
  const page = new HTMLRewriter()
    .on('title', { element: (el) => el.setInnerContent(m.title) })
    .on('meta[name="description"]', setContent(m.description))
    .on('meta[property="og:type"]', setContent('product'))
    .on('meta[property="og:title"]', setContent(m.title))
    .on('meta[property="og:description"]', setContent(m.description))
    .on('meta[property="og:url"]', setContent(m.url))
    .on('meta[property="og:image"]', setContent(m.image || `${SITE}/assets/hero.webp`))
    .on('link[rel="canonical"]', { element: (el) => el.setAttribute('href', m.url) })
    .on('script[type="application/ld+json"]', { element: (el) => el.remove() })
    .on('head', { element: (el) => el.append(`<script type="application/ld+json">${json}</script>`, { html: true }) })
    .transform(shell)
  const res = new Response(page.body, page)
  res.headers.set('Cache-Control', 'no-cache')
  return res
}

export async function sitemap(env) {
  const rows = await productRows(env)
  const urls = [`  <url>\n    <loc>${SITE}/</loc>\n  </url>`]
  for (const row of rows) {
    urls.push(`  <url>\n    <loc>${SITE}${productPath(row)}</loc>\n  </url>`)
  }
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=3600' } })
}
