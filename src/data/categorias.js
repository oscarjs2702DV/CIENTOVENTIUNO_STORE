// Páginas por tipo de prenda (/hoodies, /busos, /camisetas, /ropa-personalizada)
// y nombres descriptivos de cada producto para Google y Merchant Center.
// Lo usan la tienda y el Worker (worker/seo.js), así los dos dicen lo mismo.
import { slugify } from '../lib/seo.js'

// Nombre con las palabras que la gente busca, por producto (slug del nombre).
// Si se crea un producto nuevo y no está aquí, se usa su nombre normal.
const SEO_NAMES = {
  hoodies: 'Hoodie con capota en algodón perchado 480 gr',
  'buso-algodon-perchado': 'Buso cuello redondo en algodón perchado 300 gr',
  'camiseta-oversize': 'Camiseta oversize en algodón pesado 300 gr',
  'camiseta-basica': 'Camiseta básica en tela fría 210 gr',
}
export const seoName = (p) => SEO_NAMES[slugify(p.name)] || p.name

const ENVIO = '¿Hacen envíos a toda Colombia?'
const ENVIO_R = 'Sí. Despachamos en 1 a 2 días hábiles desde Bogotá. El envío es gratis cuando tu compra incluye al menos una prenda de más de $70.000.'
const DISENO = '¿Puedo ponerle mi propio diseño?'
const DISENO_R = 'Sí. En "Diseña la tuya" subes tu imagen, la ves en 3D sobre la prenda y eliges dónde va: pecho, corazón, manga o espalda.'

export const CATEGORIES = [
  {
    slug: 'hoodies',
    match: (p) => /hoodie/i.test(p.category || p.name),
    label: 'Hoodies',
    title: 'Hoodies y busos con capota en Colombia | CIENTOVENTIUNO',
    description: 'Hoodies o busos con capota en algodón perchado de 480 gr, hechos en Bogotá en 13 colores. Gruesos, suaves por dentro y con envío gratis a toda Colombia.',
    kicker: 'Abrigados de verdad',
    h1: 'Hoodies y busos con capota',
    intro: [
      'Nuestros hoodies son busos con capota en algodón perchado de 480 gr: gruesos, suaves por dentro y con capucha amplia. Los hacemos en Bogotá y los tienes en 13 colores.',
      'Si lo quieres sin capota, mira los busos cuello redondo. Y si quieres uno único, estampamos tu diseño.',
    ],
    faq: [
      ['¿Qué diferencia hay entre un hoodie y un buso?', 'El hoodie es un buso con capota (capucha). El buso clásico no tiene capota y lleva cuello redondo.'],
      ['¿De qué tela son los hoodies?', 'De algodón perchado de 480 gr: la cara de adentro es afelpada, por eso son tan suaves y abrigados.'],
      [ENVIO, ENVIO_R],
      [DISENO, DISENO_R],
    ],
  },
  {
    slug: 'busos',
    match: (p) => /^bus|buzo/i.test(p.category || p.name),
    label: 'Busos',
    title: 'Busos cuello redondo en algodón perchado | CIENTOVENTIUNO',
    description: 'Busos cuello redondo en algodón perchado de 300 gr, hechos en Bogotá en 13 colores. Suaves, abrigados y fáciles de combinar. Envíos a toda Colombia.',
    kicker: 'Para todos los días',
    h1: 'Busos cuello redondo',
    intro: [
      'Busos en algodón perchado de 300 gr con cuello redondo en tejido RIB: suaves por dentro, abrigados y fáciles de combinar. Hechos en Bogotá, en 13 colores.',
      '¿Buscas un buso con capota? Mira nuestros hoodies.',
    ],
    faq: [
      ['¿El buso tiene capota?', 'No, es de cuello redondo. Si lo quieres con capota, mira los hoodies.'],
      ['¿De qué tela son los busos?', 'De algodón perchado de 300 gr, afelpado por dentro: abriga sin ser pesado.'],
      [ENVIO, ENVIO_R],
      [DISENO, DISENO_R],
    ],
  },
  {
    slug: 'camisetas',
    match: (p) => /camiseta/i.test(p.category || p.name),
    label: 'Camisetas',
    title: 'Camisetas oversize y básicas en algodón y tela fría | CIENTOVENTIUNO',
    description: 'Camiseta oversize en algodón pesado de 300 gr y camiseta básica en tela fría de 210 gr, hechas en Bogotá en 13 colores. Envíos a toda Colombia.',
    kicker: 'Oversize y básicas',
    h1: 'Camisetas oversize y básicas',
    intro: [
      'La camiseta oversize es de algodón pesado de 300 gr, holgada, de hombro caído y con cuello redondo en RIB. La básica es de tela fría de 210 gr: fresca y liviana, para tierra fría o caliente.',
      'Las dos se hacen en Bogotá y vienen en 13 colores. También puedes estamparles tu diseño.',
    ],
    faq: [
      ['¿Qué es una camiseta oversize?', 'Una camiseta de corte holgado y hombro caído, más amplia que una camiseta clásica.'],
      ['¿Qué es la tela fría?', 'Una tela liviana y fresca que se siente suave y no da calor. Es la de nuestra camiseta básica.'],
      [ENVIO, ENVIO_R],
      [DISENO, DISENO_R],
    ],
  },
  {
    slug: 'ropa-personalizada',
    match: () => true,
    design: true,
    label: 'Ropa personalizada',
    title: 'Busos, hoodies y camisetas personalizadas con tu diseño | CIENTOVENTIUNO',
    description: 'Estampa tu diseño en hoodies, busos y camisetas. Súbelo, míralo en 3D sobre la prenda y elige dónde va. Hecho en Bogotá, envíos a toda Colombia.',
    kicker: 'Diseña la tuya',
    h1: 'Ropa personalizada con tu diseño',
    intro: [
      'Estampamos tu imagen en hoodies, busos, camisetas oversize y básicas, en cualquiera de nuestros 13 colores. Subes el diseño, lo ves en 3D sobre la prenda antes de pagar y eliges dónde va: pecho, corazón, manga o espalda.',
      'Sirve para un regalo, tu equipo, un evento o tu propia marca. En Bogotá puedes pagar la mitad al pedir y la otra mitad cuando la recibas.',
    ],
    faq: [
      ['¿Cómo pido una prenda personalizada?', 'Entra a "Diseña la tuya", elige la prenda y el color, sube tu imagen y marca dónde la quieres. Ves el precio al instante.'],
      ['¿Puedo ver cómo queda antes de comprar?', 'Sí, la prenda se ve en 3D con tu diseño y la puedes girar.'],
      ['¿Cuánto se demora?', 'La hacemos en 3 a 5 días hábiles y luego la despachamos a toda Colombia.'],
      ['¿Puedo devolverla?', 'Si llega con un defecto te la cambiamos. Por ser hecha a tu gusto, no tiene cambio por retracto.'],
    ],
  },
]

export const findCategory = (slug) => CATEGORIES.find((c) => c.slug === slug) || null
export const categoryPath = (c) => `/${c.slug}`
