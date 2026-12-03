import { CARRIERS, carrierLabel, productionDays, transitDays } from '../src/data/envios.js'

// Correo de bienvenida. Se envía con Resend solo si están los secretos
// RESEND_API_KEY y MAIL_FROM (p. ej. "CIENTOVENTIUNO <hola@tudominio.com>").
// Sin ellos no se envía nada y el registro funciona igual.
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))

export function welcomeHtml(name, origin) {
  const hola = name ? `Hola, ${esc(name)}` : 'Hola'
  return `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="dark"><title>Bienvenido a CIENTOVENTIUNO</title></head>
<body style="margin:0;padding:0;background:#0a0a0a;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#0a0a0a;">
<tr><td align="center" style="padding:32px 16px;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#121212;border:1px solid #2a2a2a;">
    <tr><td align="center" style="padding:32px 24px 8px;">
      <img src="${origin}/assets/logo-correo.png" width="160" height="80" alt="CIENTOVENTIUNO" style="display:block;border:0;">
    </td></tr>
    <tr><td align="center" style="padding:16px 32px 0;font-family:Arial,Helvetica,sans-serif;">
      <p style="margin:0;color:#8A2BE2;font-size:13px;letter-spacing:3px;text-transform:uppercase;">${hola}</p>
      <h1 style="margin:12px 0 0;color:#ffffff;font-size:26px;line-height:1.3;letter-spacing:1px;">
        Te has registrado exitosamente en CIENTOVENTIUNO
      </h1>
      <p style="margin:16px 0 0;color:#bdbdbd;font-size:15px;line-height:1.6;">
        Gracias por unirte. Ya puedes guardar tus datos, completar tu perfil y recibir
        sugerencias pensadas para ti.
      </p>
    </td></tr>
    <tr><td align="center" style="padding:28px 32px 36px;">
      <a href="${origin}/" style="display:inline-block;background:#8A2BE2;color:#ffffff;text-decoration:none;font-family:Arial,Helvetica,sans-serif;font-size:14px;font-weight:bold;letter-spacing:2px;text-transform:uppercase;padding:14px 28px;">
        Ir a la tienda
      </a>
    </td></tr>
  </table>
  <p style="margin:20px 0 0;color:#666666;font-family:Arial,Helvetica,sans-serif;font-size:12px;">
    Recibes este correo porque creaste una cuenta en CIENTOVENTIUNO.
  </p>
</td></tr></table>
</body></html>`
}

export function sendWelcome(env, ctx, { name, email, origin }) {
  if (!env.RESEND_API_KEY || !env.MAIL_FROM) return
  const job = fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: env.MAIL_FROM,
      to: [email],
      subject: 'Te has registrado exitosamente en CIENTOVENTIUNO',
      html: welcomeHtml(name, origin),
      text: `${name ? `Hola, ${name}. ` : ''}Te has registrado exitosamente en CIENTOVENTIUNO. Visítanos en ${origin}/`,
    }),
  }).then(async (r) => { if (!r.ok) console.error('Correo de bienvenida falló', r.status, await r.text()) })
    .catch((err) => console.error('Correo de bienvenida falló', err))
  // El envío sigue después de responder, para no hacer esperar al cliente.
  if (ctx?.waitUntil) ctx.waitUntil(job)
  return job
}

// ---------- Código para confirmar el correo al crear cuenta ----------
// Se activa solo cuando hay servicio de correo configurado.
export const mailReady = (env) => Boolean(env.RESEND_API_KEY && env.MAIL_FROM)

// Los correos necesitan una dirección pública fija para el logo: la de la tienda publicada.
const MAIL_LOGO = 'https://cientoventiuno.com.de/assets/logo-correo.png'

export async function sendCode(env, { email, code }) {
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: env.MAIL_FROM,
      to: [email],
      subject: 'CÓDIGO DE REGISTRO DE CIENTOVENTIUNO',
      html: `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="color-scheme" content="dark"></head>
<body style="margin:0;padding:32px 16px;background:#0a0a0a;font-family:Arial,Helvetica,sans-serif;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#121212;border:1px solid #2a2a2a;">
<tr><td align="center" style="padding:32px 28px 0;">
<img src="${MAIL_LOGO}" width="160" height="80" alt="CIENTOVENTIUNO" style="display:block;border:0;">
</td></tr>
<tr><td align="center" style="padding:24px 28px 32px;">
<p style="margin:0;color:#8A2BE2;font-size:14px;font-weight:bold;letter-spacing:3px;text-transform:uppercase;">Código de registro</p>
<p style="margin:16px 0 0;color:#d6d6d6;font-size:15px;font-weight:600;line-height:1.6;">Escribe este código en CIENTOVENTIUNO para terminar de crear tu cuenta:</p>
<p style="margin:20px 0 0;color:#ffffff;font-size:38px;font-weight:900;letter-spacing:10px;">${code}</p>
<p style="margin:20px 0 0;color:#9a9a9a;font-size:13px;font-weight:600;line-height:1.6;">Vence en 10 minutos. Si no fuiste tú, ignora este correo.</p>
</td></tr></table></td></tr></table></body></html>`,
      text: `Tu código de registro de CIENTOVENTIUNO es ${code}. Vence en 10 minutos. Si no fuiste tú, ignora este correo.`,
    }),
  })
  if (!r.ok) {
    console.error('Correo con código falló', r.status, await r.text())
    throw new Error('envío')
  }
}

// ---------- Aviso interno de venta ----------
// Cada pago aprobado manda un resumen al correo de ventas de la tienda.
export const SALES_EMAIL = 'ciento21store@gmail.com'
const cop = (n) => '$' + Number(n).toLocaleString('es-CO')

const SITE = 'https://cientoventiuno.com.de'
const ZONE_NAMES = { centro: 'Frente centro', corazon: 'Corazón', manga: 'Manga', abajo: 'Abajo a la izquierda', espalda: 'Espalda grande' }
// Imagen principal (si alguna zona la usa), la imagen propia de cada zona y los dos mock-ups.
const designLinks = ({ designId: id, zones = [], own = [] }) => [
  ...(zones.some((z) => !own.includes(z)) ? [['Imagen original', `${SITE}/img/diseno-${id}-original.png`]] : []),
  ...own.map((z) => [`Imagen ${ZONE_NAMES[z] || z}`, `${SITE}/img/diseno-${id}-original-${z}.png`]),
  ['Mock-up frente', `${SITE}/img/diseno-${id}-frente.webp`],
  ['Mock-up espalda', `${SITE}/img/diseno-${id}-espalda.webp`],
]

export async function sendSaleNotice(env, order, paymentMethod) {
  if (!mailReady(env)) return
  const b = JSON.parse(order.buyer)
  const items = JSON.parse(order.items)
  const envio = b.shippingOnDelivery ? 'Contra entrega (lo cobra la transportadora)' : order.shipping ? cop(order.shipping) : 'Gratis'
  const rows = [
    ['Pedido', order.reference],
    ...(order.balance > 0
      ? [['Total del pedido', cop(order.total)], ['Pagado por Wompi (mitad)', cop(order.pay_now)], ['Saldo contraentrega', cop(order.balance)]]
      : [['Total pagado', cop(order.total)]]),
    ['Envío', envio],
    ['Medio de pago', paymentMethod || '—'],
    ['Cliente', b.name],
    ['Correo', b.email],
    ['Celular', b.phone],
    ['Documento', `${b.docType} ${b.doc}`],
    ['Dirección', `${b.address}, ${b.city}, ${b.department}`],
    ['Notas', b.notes || '—'],
  ]
  const lines = items.map((i) => `${i.qty} × ${i.name} · ${i.color}${i.size ? ' · Talla ' + i.size : ''} · ${cop(i.price * i.qty)}` +
    (i.custom ? ` · Ubicaciones: ${i.custom.zones.map((z) => ZONE_NAMES[z] || z).join(' + ')}` : ''))
  const designs = items.filter((i) => i.custom)
  const designHtml = designs.map((i) => `<p style="margin:0 0 4px;color:#ffffff;">${esc(i.name)} · ${esc(i.color)}</p>
<p style="margin:0 0 12px;">${designLinks(i.custom).map(([k, u]) => `<a href="${u}" style="color:#b57bff;">${k}</a>`).join(' · ')}</p>`).join('')
  const td = 'padding:6px 10px;border-bottom:1px solid #2a2a2a;font-size:14px;'
  const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"></head>
<body style="margin:0;padding:24px 12px;background:#0a0a0a;font-family:Arial,Helvetica,sans-serif;color:#e6e6e6;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;margin:0 auto;background:#121212;border:1px solid #2a2a2a;">
<tr><td style="padding:20px 20px 8px;"><p style="margin:0;color:#8A2BE2;font-size:13px;font-weight:bold;letter-spacing:3px;">${b.test ? 'PRUEBA · ' : ''}NUEVA VENTA</p></td></tr>
<tr><td style="padding:0 10px;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0">
${rows.map(([k, v]) => `<tr><td style="${td}color:#9a9a9a;white-space:nowrap;">${k}</td><td style="${td}color:#ffffff;">${esc(v)}</td></tr>`).join('')}
</table></td></tr>
<tr><td style="padding:16px 20px 4px;color:#9a9a9a;font-size:13px;letter-spacing:2px;">PRODUCTOS</td></tr>
<tr><td style="padding:0 20px 20px;font-size:14px;line-height:1.7;color:#ffffff;">${lines.map(esc).join('<br>')}</td></tr>
${designs.length ? `<tr><td style="padding:4px 20px 4px;color:#9a9a9a;font-size:13px;letter-spacing:2px;">DISEÑOS DEL CLIENTE</td></tr>
<tr><td style="padding:0 20px 20px;font-size:14px;line-height:1.6;">${designHtml}</td></tr>` : ''}
</table></body></html>`
  const text = [`${b.test ? '[PRUEBA] ' : ''}Nueva venta`, ...rows.map(([k, v]) => `${k}: ${v}`), '', 'Productos:', ...lines].join('\n')
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: env.MAIL_FROM,
      to: [SALES_EMAIL],
      reply_to: b.email,
      subject: `${b.test ? '[PRUEBA] ' : ''}Nueva venta ${order.reference} · ${cop(order.total)}${order.balance > 0 ? ' (mitad pagada)' : ''}${designs.length ? ' · Personalizada' : ''}`,
      html,
      text,
    }),
  })
  if (!r.ok) console.error('Aviso de venta falló', r.status, await r.text())
}

// ---------- Correos al cliente sobre su pedido ----------
// 1) Pago recibido  2) Pedido enviado (guía)  3) Pedido entregado.
const WHATSAPP = { link: 'https://wa.me/573026925030', label: '+57 302 692 5030' }

const btn = (href, label) => `<a href="${href}" style="display:inline-block;background:#8A2BE2;color:#ffffff;text-decoration:none;font-size:14px;font-weight:bold;letter-spacing:2px;text-transform:uppercase;padding:14px 26px;">${label}</a>`

// Plantilla común: logo, título, cuerpo (HTML ya escapado) y pie con WhatsApp.
function customerMail({ kicker, title, body }) {
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="dark"></head>
<body style="margin:0;padding:32px 12px;background:#0a0a0a;font-family:Arial,Helvetica,sans-serif;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:540px;background:#121212;border:1px solid #2a2a2a;">
<tr><td align="center" style="padding:32px 24px 0;"><img src="${MAIL_LOGO}" width="160" height="80" alt="CIENTOVENTIUNO" style="display:block;border:0;"></td></tr>
<tr><td style="padding:24px 28px 8px;text-align:center;">
<p style="margin:0;color:#8A2BE2;font-size:13px;font-weight:bold;letter-spacing:3px;text-transform:uppercase;">${kicker}</p>
<h1 style="margin:12px 0 0;color:#ffffff;font-size:24px;line-height:1.3;">${title}</h1>
</td></tr>
<tr><td style="padding:8px 28px 28px;color:#d6d6d6;font-size:15px;line-height:1.6;">${body}</td></tr>
</table>
<p style="margin:20px 0 0;color:#777777;font-size:12px;line-height:1.6;max-width:520px;">¿Dudas? Escríbenos al WhatsApp <a href="${WHATSAPP.link}" style="color:#b57bff;">${WHATSAPP.label}</a> con la referencia de tu pedido.</p>
</td></tr></table></body></html>`
}

const orderLink = (o) => `${SITE}/?pedido=${encodeURIComponent(o.reference)}`
const firstName = (b) => esc(String(b.name || '').trim().split(/\s+/)[0] || '')
const itemsHtml = (items) => items.map((i) => `${i.qty} × ${esc(i.name)} · ${esc(i.color)}${i.size ? ' · Talla ' + esc(i.size) : ''}`).join('<br>')
const box = (inner) => `<div style="margin:18px 0;padding:16px;background:#1b1b1b;border:1px solid #2a2a2a;">${inner}</div>`

async function mailCustomer(env, order, subject, html, text) {
  if (!mailReady(env)) throw new Error('el servicio de correo no está configurado')
  const b = JSON.parse(order.buyer)
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: env.MAIL_FROM, to: [b.email], reply_to: SALES_EMAIL, subject: `${b.test ? '[PRUEBA] ' : ''}${subject}`, html, text }),
  })
  if (!r.ok) {
    const detail = await r.text()
    console.error('Correo al cliente falló', r.status, detail)
    throw new Error(`Resend respondió ${r.status}: ${detail.slice(0, 160)}`)
  }
  return true
}

// 1) Apenas se aprueba el pago.
export function sendPaidEmail(env, order) {
  const b = JSON.parse(order.buyer)
  const items = JSON.parse(order.items)
  const days = productionDays(items)
  const pay = order.balance > 0
    ? `Pagaste <b style="color:#fff;">${cop(order.pay_now)}</b> por Wompi. El saldo de <b style="color:#fff;">${cop(order.balance)}</b> lo pagas cuando recibas tu pedido.`
    : `Total pagado: <b style="color:#fff;">${cop(order.total)}</b>.`
  const body = `<p style="margin:0;">Hola ${firstName(b)}, recibimos tu pago y tu pedido ya entró a producción.</p>
${box(`<p style="margin:0 0 8px;color:#9a9a9a;font-size:13px;">Pedido ${esc(order.reference)}</p><p style="margin:0;color:#fff;">${itemsHtml(items)}</p><p style="margin:12px 0 0;">${pay}</p>`)}
<p style="margin:0;"><b style="color:#fff;">¿Qué sigue?</b></p>
<p style="margin:8px 0 0;">1. Hacemos tu pedido en <b style="color:#fff;">${days} días hábiles</b>.</p>
<p style="margin:4px 0 0;">2. Cuando lo entreguemos a la transportadora, te enviamos <b style="color:#fff;">a este correo</b> el número de guía para que veas dónde va.</p>
<p style="margin:16px 0 0;color:#9a9a9a;font-size:13px;">Mantente pendiente de tu correo y revisa también la carpeta de spam o promociones.</p>
<p style="margin:24px 0 0;text-align:center;">${btn(orderLink(order), 'Ver mi pedido')}</p>`
  const text = `Hola, recibimos tu pago del pedido ${order.reference} y ya entró a producción. Lo hacemos en ${days} días hábiles. Cuando lo enviemos te llegará a este correo el número de guía. Revisa también spam. Ver tu pedido: ${orderLink(order)}`
  return mailCustomer(env, order, `Recibimos tu pago · Pedido ${order.reference}`,
    customerMail({ kicker: 'Pago recibido', title: '¡Gracias por tu compra!', body }), text)
}

// 2) Al marcarlo enviado en el panel.
export function sendShippedEmail(env, order) {
  const b = JSON.parse(order.buyer)
  const carrier = carrierLabel({ carrier: order.carrier, carrierName: order.carrier_name })
  const url = CARRIERS[order.carrier]?.url
  const saldo = order.balance > 0
    ? `<p style="margin:16px 0 0;color:#fff;">Recuerda tener listo el saldo de <b>${cop(order.balance)}</b> para pagarlo al recibir.</p>` : ''
  const envio = b.shippingOnDelivery
    ? `<p style="margin:16px 0 0;">El valor del envío lo pagas directamente a ${esc(carrier)} al recibir.</p>` : ''
  const body = `<p style="margin:0;">Hola ${firstName(b)}, tu pedido <b style="color:#fff;">${esc(order.reference)}</b> ya salió con <b style="color:#fff;">${esc(carrier)}</b>.</p>
${box(`<p style="margin:0;color:#9a9a9a;font-size:13px;text-align:center;">Número de guía</p><p style="margin:8px 0 0;color:#fff;font-size:28px;font-weight:900;letter-spacing:3px;text-align:center;">${esc(order.tracking)}</p>`)}
<p style="margin:0;">${url ? 'Copia este número y pégalo en la página de rastreo para ver dónde va tu paquete.' : `Con este número puedes consultar tu envío en la página de ${esc(carrier)}.`}</p>
<p style="margin:12px 0 0;">Tiempo aproximado de entrega: <b style="color:#fff;">${transitDays(b)}</b>.</p>
<p style="margin:8px 0 0;color:#9a9a9a;font-size:13px;">Dirección: ${esc(b.address)}, ${esc(b.city)}, ${esc(b.department)}</p>
${saldo}${envio}
${url ? `<p style="margin:24px 0 0;text-align:center;">${btn(url, `Rastrear en ${esc(carrier)}`)}</p>` : ''}
<p style="margin:16px 0 0;text-align:center;"><a href="${orderLink(order)}" style="color:#b57bff;font-size:14px;">Ver mi pedido</a></p>`
  const text = `Tu pedido ${order.reference} ya salió con ${carrier}. Número de guía: ${order.tracking}. ${url ? 'Rastréalo en ' + url + '. ' : ''}Tiempo aproximado: ${transitDays(b)}.${order.balance > 0 ? ` Ten listo el saldo de ${cop(order.balance)} para pagar al recibir.` : ''}`
  return mailCustomer(env, order, `Tu pedido va en camino · Guía ${order.tracking}`,
    customerMail({ kicker: 'Pedido enviado', title: 'Tu pedido va en camino', body }), text)
}

// 3) Al marcarlo entregado.
export function sendDeliveredEmail(env, order) {
  const b = JSON.parse(order.buyer)
  const body = `<p style="margin:0;">Hola ${firstName(b)}, tu pedido <b style="color:#fff;">${esc(order.reference)}</b> ya fue entregado. Esperamos que lo disfrutes.</p>
<p style="margin:16px 0 0;">Si algo no está bien con tu prenda, escríbenos y lo solucionamos. Y si te gustó, nos encantaría verte con ella: etiquétanos en Instagram.</p>
<p style="margin:24px 0 0;text-align:center;">${btn(SITE + '/', 'Ir a la tienda')}</p>`
  const text = `Tu pedido ${order.reference} ya fue entregado. ¡Gracias por comprar en CIENTOVENTIUNO! Si algo no está bien, escríbenos.`
  return mailCustomer(env, order, `Tu pedido fue entregado · ${order.reference}`,
    customerMail({ kicker: 'Pedido entregado', title: '¡Gracias por comprar en CIENTOVENTIUNO!', body }), text)
}
