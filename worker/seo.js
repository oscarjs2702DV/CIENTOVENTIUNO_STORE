// Páginas para Google: /producto/<nombre> y las páginas por tipo de prenda
// (/hoodies, /busos...) se entregan con el título, la descripción, los datos
// y el texto ya escritos (también para buscadores que no ejecutan JavaScript).
// /sitemap.xml lista todas las páginas y /feed/google.xml es la lista de
// productos para Google Merchant Center (Shopping y Gemini).
import { productPath, slugify } from '../src/lib/seo.js'
import { CATEGORIES, categoryPath, seoName } from '../src/data/categorias.js'
import { PAGES } from '../src/data/info.js'

const SITE = 'https://cientoventiuno.com.de'
const BRAND = 'CIENTOVENTIUNO'

const productRows = async (env) =>
  (await env.DB.prepare('SELECT id,name,category,description,material,price,stock,sizes,variants FROM products ORDER BY created_at DESC').all()).results

const parse = (text, fallback) => { try { return JSON.parse(text) } catch { return fallback } }
const variantsOf = (row) => parse(row.variants, [])
const imagesOf = (row) => variantsOf(row).flatMap((v) => v.images || [])

// "AZÚL OSCURO" → "Azul Oscuro"
const colorLabel = (name) => String(name || '').replace(/AZÚL/gi, 'Azul').toLowerCase()
  .replace(/(^|\s)\p{L}/gu, (c) => c.toUpperCase())

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])
const ld = (data) => `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`
const cop = (n) => '$' + Number(n).toLocaleString('es-CO')

// Corta en una palabra completa para que Google no la deje a medias.
function clip(text, max) {
  const t = text.replace(/\s+/g, ' ').trim()
  if (t.length <= max) return t
  return t.slice(0, t.lastIndexOf(' ', max - 1)).replace(/[\s.,;:·-]+$/, '') + '…'
}

// Envío gratis desde $70.000 (src/data/info.js) y retracto de 5 días hábiles (Ley 1480).
const FREE_FROM = 70000
const RETURN_POLICY = {
  '@type': 'MerchantReturnPolicy',
  applicableCountry: 'CO',
  returnPolicyCategory: 'https://schema.org/MerchantReturnFiniteReturnWindow',
  merchantReturnDays: 5,
  returnMethod: 'https://schema.org/ReturnByMail',
  returnFees: 'https://schema.org/ReturnShippingFees',
}
const FREE_SHIPPING = {
  '@type': 'OfferShippingDetails',
  shippingRate: { '@type': 'MonetaryAmount', value: 0, currency: 'COP' },
  shippingDestination: { '@type': 'DefinedRegion', addressCountry: 'CO' },
  deliveryTime: {
    '@type': 'ShippingDeliveryTime',
    handlingTime: { '@type': 'QuantitativeValue', minValue: 1, maxValue: 2, unitCode: 'DAY' },
    transitTime: { '@type': 'QuantitativeValue', minValue: 1, maxValue: 8, unitCode: 'DAY' },
  },
}

function meta(row) {
  const url = SITE + productPath(row)
  const images = imagesOf(row).slice(0, 6).map((i) => SITE + i)
  const name = seoName(row)
  const title = `${name} | ${BRAND}`
  const description = clip(`${name}, hecho en Bogotá. ${row.description || ''} Envíos a toda Colombia.`, 160)
  const offer = {
    '@type': 'Offer',
    url,
    price: row.price,
    priceCurrency: 'COP',
    itemCondition: 'https://schema.org/NewCondition',
    availability: row.stock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
    seller: { '@type': 'Organization', name: BRAND },
    hasMerchantReturnPolicy: RETURN_POLICY,
  }
  if (row.price >= FREE_FROM) offer.shippingDetails = FREE_SHIPPING
  const data = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name,
    description: clip(`${row.description || ''} ${row.material || ''}`.trim() || description, 500),
    image: images,
    sku: row.id,
    category: row.category,
    color: variantsOf(row).map((v) => colorLabel(v.colorName)).join(', '),
    brand: { '@type': 'Brand', name: BRAND },
    offers: offer,
  }
  return { url, title, description, image: images[0], data }
}

// Texto de la página ya escrito dentro de #root; React lo reemplaza al cargar.
function productHtml(row) {
  const cat = CATEGORIES.find((c) => !c.design && c.match(row))
  const colors = variantsOf(row).map((v) => colorLabel(v.colorName)).join(', ')
  return `<div class="mx-auto max-w-3xl px-5 pb-16 pt-32 font-body text-chalk/80">
<h1 class="font-display text-4xl uppercase text-white">${esc(seoName(row))}</h1>
<p class="mt-4">${esc(row.description)}</p><p class="mt-2">${esc(row.material)}</p>
<p class="mt-2 text-white">${cop(row.price)} · Colores: ${esc(colors)} · Tallas: ${esc(parse(row.sizes, []).join(', '))}</p>
<p class="mt-6"><a href="/">Tienda</a>${cat ? ` · <a href="${categoryPath(cat)}">${esc(cat.label)}</a>` : ''} · <a href="/ropa-personalizada">Ropa personalizada</a></p>
</div>`
}

function categoryHtml(cat, rows) {
  const items = rows.map((r) => `<li><a href="${productPath(r)}">${esc(seoName(r))}</a> · ${cop(r.price)}</li>`).join('')
  const faq = cat.faq.map(([q, a]) => `<h3 class="mt-4 text-white">${esc(q)}</h3><p>${esc(a)}</p>`).join('')
  const others = CATEGORIES.filter((c) => c !== cat).map((c) => `<a href="${categoryPath(c)}">${esc(c.label)}</a>`).join(' · ')
  return `<div class="mx-auto max-w-3xl px-5 pb-16 pt-32 font-body text-chalk/80">
<h1 class="font-display text-4xl uppercase text-white">${esc(cat.h1)}</h1>
${cat.intro.map((p) => `<p class="mt-4">${esc(p)}</p>`).join('')}
<ul class="mt-6">${items}</ul>
<h2 class="mt-10 font-display text-2xl uppercase text-white">Preguntas frecuentes</h2>${faq}
<p class="mt-8"><a href="/">Tienda</a> · ${others}</p>
</div>`
}

const setContent = (value) => ({ element: (el) => el.setAttribute('content', value) })

// Cambia el título, la descripción y los datos de la tienda por los de la página.
function rewrite(shell, m, html, type = 'website') {
  const page = new HTMLRewriter()
    .on('title', { element: (el) => el.setInnerContent(m.title) })
    .on('meta[name="description"]', setContent(m.description))
    .on('meta[property="og:type"]', setContent(type))
    .on('meta[property="og:title"]', setContent(m.title))
    .on('meta[property="og:description"]', setContent(m.description))
    .on('meta[property="og:url"]', setContent(m.url))
    .on('meta[property="og:image"]', setContent(m.image || `${SITE}/assets/hero.webp`))
    .on('link[rel="canonical"]', { element: (el) => el.setAttribute('href', m.url) })
    .on('script[type="application/ld+json"]', { element: (el) => el.remove() })
    .on('head', { element: (el) => el.append([].concat(m.data).map(ld).join(''), { html: true }) })
    .on('div#root', { element: (el) => el.setInnerContent(html, { html: true }) })
    .transform(shell)
  const res = new Response(page.body, page)
  res.headers.set('Cache-Control', 'no-cache')
  return res
}

const shellOf = (request, env, url) => env.ASSETS.fetch(new Request(new URL('/', url), request))

function breadcrumbs(trail) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [['Tienda', '/'], ...trail].map(([name, path], i) => ({
      '@type': 'ListItem', position: i + 1, name, item: SITE + path,
    })),
  }
}

export async function productPage(request, env, url, slug) {
  const rows = await productRows(env)
  const row = rows.find((r) => slugify(r.name) === slug) || rows.find((r) => r.id === slug)
  const shell = await shellOf(request, env, url)

  if (!row) {
    const page = new Response(shell.body, { status: 404, headers: shell.headers })
    page.headers.set('X-Robots-Tag', 'noindex')
    return page
  }
  // Enlaces antiguos (con el código del producto) van a la dirección con el nombre.
  const path = productPath(row)
  if (url.pathname !== path) return Response.redirect(new URL(path, url).toString(), 301)

  const m = meta(row)
  const cat = CATEGORIES.find((c) => !c.design && c.match(row))
  m.data = [m.data, breadcrumbs(cat ? [[cat.label, categoryPath(cat)], [m.data.name, path]] : [[m.data.name, path]])]
  return rewrite(shell, m, productHtml(row), 'product')
}

export async function categoryPage(request, env, url, cat) {
  const rows = (await productRows(env)).filter(cat.match)
  const shell = await shellOf(request, env, url)
  const pageUrl = SITE + categoryPath(cat)
  const firstImage = rows[0] && imagesOf(rows[0])[0]
  const m = {
    url: pageUrl,
    title: cat.title,
    description: cat.description,
    image: firstImage ? SITE + firstImage : null,
    data: [
      {
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        name: cat.h1,
        description: cat.description,
        url: pageUrl,
        mainEntity: {
          '@type': 'ItemList',
          itemListElement: rows.map((r, i) => ({ '@type': 'ListItem', position: i + 1, url: SITE + productPath(r), name: seoName(r) })),
        },
      },
      breadcrumbs([[cat.label, categoryPath(cat)]]),
    ],
  }
  return rewrite(shell, m, categoryHtml(cat, rows))
}

// Páginas de información (/envios, /devoluciones...) con su texto ya escrito,
// para que Google y Merchant Center lean la política sin ejecutar JavaScript.
export async function infoPage(request, env, url, slug) {
  const page = PAGES[slug]
  const shell = await shellOf(request, env, url)
  const block = (b) => typeof b === 'string'
    ? `<p class="mt-3">${esc(b)}</p>`
    : `<ul class="mt-3">${b.list.map((li) => `<li>${esc(li)}</li>`).join('')}</ul>`
  const html = `<div class="mx-auto max-w-3xl px-5 pb-16 pt-32 font-body text-chalk/80">
<h1 class="font-display text-4xl uppercase text-white">${esc(page.title)}</h1>
<p class="mt-4">${esc(page.intro)}</p>${page.highlight ? `<p class="mt-4 text-white">${esc(page.highlight)}</p>` : ''}
${page.sections.map((s) => `<h2 class="mt-8 font-display text-2xl uppercase text-white">${esc(s.h)}</h2>${s.body.map(block).join('')}`).join('')}
<p class="mt-8"><a href="/">Volver a la tienda</a></p>
</div>`
  const m = {
    url: `${SITE}/${slug}`,
    title: `${page.title} | ${BRAND}`,
    description: clip(page.intro, 160),
    data: [breadcrumbs([[page.title, `/${slug}`]])],
  }
  return rewrite(shell, m, html)
}

export async function sitemap(env) {
  const rows = await productRows(env)
  const paths = ['/', ...CATEGORIES.map(categoryPath), ...rows.map(productPath), ...Object.keys(PAGES).map((s) => `/${s}`)]
  const urls = paths.map((p) => `  <url>\n    <loc>${SITE}${p}</loc>\n  </url>`)
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=3600' } })
}

// Lista de productos para Google Merchant Center: una fila por color y talla,
// agrupadas por prenda (item_group_id). Google la vuelve a leer sola cada día.
export async function merchantFeed(env) {
  const rows = await productRows(env)
  const items = []
  for (const row of rows) {
    const cat = CATEGORIES.find((c) => !c.design && c.match(row))
    const name = seoName(row)
    const description = clip(`${name}. ${row.description || ''} ${row.material || ''} Hecho en Bogotá, Colombia. Envíos a toda Colombia.`, 4900)
    const sizes = parse(row.sizes, [])
    for (const v of variantsOf(row)) {
      const color = colorLabel(v.colorName)
      const images = (v.images || []).map((i) => SITE + i)
      if (!images.length) continue
      for (const size of sizes.length ? sizes : ['Única']) {
        const fields = [
          ['g:id', `${row.id.slice(0, 8)}-${slugify(v.colorName)}-${slugify(size)}`.slice(0, 50)],
          ['g:item_group_id', row.id],
          ['g:title', clip(`${name} ${color} talla ${size} - ${BRAND}`, 150)],
          ['g:description', description],
          ['g:link', `${SITE}${productPath(row)}?color=${slugify(v.colorName)}`],
          ['g:image_link', images[0]],
          ...images.slice(1, 11).map((i) => ['g:additional_image_link', i]),
          ['g:availability', row.stock > 0 ? 'in_stock' : 'out_of_stock'],
          ['g:price', `${row.price} COP`],
          ['g:brand', BRAND],
          ['g:condition', 'new'],
          ['g:identifier_exists', 'no'],
          ['g:google_product_category', '212'],
          ['g:product_type', `Ropa > ${cat ? cat.label : row.category}`],
          ['g:color', color],
          ['g:size', size],
          ['g:gender', 'unisex'],
          ['g:age_group', 'adult'],
          ['g:material', /tela fr/i.test(row.material || '') ? 'Tela fría' : 'Algodón'],
        ]
        items.push(`<item>\n${fields.map(([k, val]) => `  <${k}>${esc(val)}</${k}>`).join('\n')}\n</item>`)
      }
    }
  }
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">
<channel>
<title>${BRAND}</title>
<link>${SITE}/</link>
<description>Hoodies, busos y camisetas hechos en Bogotá</description>
${items.join('\n')}
</channel>
</rss>
`
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=3600' } })
}
