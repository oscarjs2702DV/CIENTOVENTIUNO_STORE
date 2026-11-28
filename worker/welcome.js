// Correo de bienvenida. Se envía con Resend solo si están los secretos
// RESEND_API_KEY y MAIL_FROM (p. ej. "CIENTOVEINTIUNO <hola@tudominio.com>").
// Sin ellos no se envía nada y el registro funciona igual.
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))

export function welcomeHtml(name, origin) {
  const hola = name ? `Hola, ${esc(name)}` : 'Hola'
  return `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="dark"><title>Bienvenido a CIENTOVEINTIUNO</title></head>
<body style="margin:0;padding:0;background:#0a0a0a;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#0a0a0a;">
<tr><td align="center" style="padding:32px 16px;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#121212;border:1px solid #2a2a2a;">
    <tr><td align="center" style="padding:32px 24px 8px;">
      <img src="${origin}/assets/logo-correo.png" width="160" height="80" alt="CIENTOVEINTIUNO" style="display:block;border:0;">
    </td></tr>
    <tr><td align="center" style="padding:16px 32px 0;font-family:Arial,Helvetica,sans-serif;">
      <p style="margin:0;color:#8A2BE2;font-size:13px;letter-spacing:3px;text-transform:uppercase;">${hola}</p>
      <h1 style="margin:12px 0 0;color:#ffffff;font-size:26px;line-height:1.3;letter-spacing:1px;">
        Te has registrado exitosamente en CIENTOVEINTIUNO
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
    Recibes este correo porque creaste una cuenta en CIENTOVEINTIUNO.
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
      subject: 'Te has registrado exitosamente en CIENTOVEINTIUNO',
      html: welcomeHtml(name, origin),
      text: `${name ? `Hola, ${name}. ` : ''}Te has registrado exitosamente en CIENTOVEINTIUNO. Visítanos en ${origin}/`,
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
      subject: 'CÓDIGO DE REGISTRO DE CIENTOVEINTIUNO',
      html: `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="color-scheme" content="dark"></head>
<body style="margin:0;padding:32px 16px;background:#0a0a0a;font-family:Arial,Helvetica,sans-serif;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#121212;border:1px solid #2a2a2a;">
<tr><td align="center" style="padding:32px 28px 0;">
<img src="${MAIL_LOGO}" width="160" height="80" alt="CIENTOVEINTIUNO" style="display:block;border:0;">
</td></tr>
<tr><td align="center" style="padding:24px 28px 32px;">
<p style="margin:0;color:#8A2BE2;font-size:14px;font-weight:bold;letter-spacing:3px;text-transform:uppercase;">Código de registro</p>
<p style="margin:16px 0 0;color:#d6d6d6;font-size:15px;font-weight:600;line-height:1.6;">Escribe este código en CIENTOVEINTIUNO para terminar de crear tu cuenta:</p>
<p style="margin:20px 0 0;color:#ffffff;font-size:38px;font-weight:900;letter-spacing:10px;">${code}</p>
<p style="margin:20px 0 0;color:#9a9a9a;font-size:13px;font-weight:600;line-height:1.6;">Vence en 10 minutos. Si no fuiste tú, ignora este correo.</p>
</td></tr></table></td></tr></table></body></html>`,
      text: `Tu código de registro de CIENTOVEINTIUNO es ${code}. Vence en 10 minutos. Si no fuiste tú, ignora este correo.`,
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

export async function sendSaleNotice(env, order, paymentMethod) {
  if (!mailReady(env)) return
  const b = JSON.parse(order.buyer)
  const items = JSON.parse(order.items)
  const envio = b.shippingOnDelivery ? 'Contra entrega (lo cobra la transportadora)' : order.shipping ? cop(order.shipping) : 'Gratis'
  const rows = [
    ['Pedido', order.reference],
    ['Total pagado', cop(order.total)],
    ['Envío', envio],
    ['Medio de pago', paymentMethod || '—'],
    ['Cliente', b.name],
    ['Correo', b.email],
    ['Celular', b.phone],
    ['Documento', `${b.docType} ${b.doc}`],
    ['Dirección', `${b.address}, ${b.city}, ${b.department}`],
    ['Notas', b.notes || '—'],
  ]
  const lines = items.map((i) => `${i.qty} × ${i.name} · ${i.color}${i.size ? ' · Talla ' + i.size : ''} · ${cop(i.price * i.qty)}`)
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
</table></body></html>`
  const text = [`${b.test ? '[PRUEBA] ' : ''}Nueva venta`, ...rows.map(([k, v]) => `${k}: ${v}`), '', 'Productos:', ...lines].join('\n')
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: env.MAIL_FROM,
      to: [SALES_EMAIL],
      reply_to: b.email,
      subject: `${b.test ? '[PRUEBA] ' : ''}Nueva venta ${order.reference} · ${cop(order.total)}`,
      html,
      text,
    }),
  })
  if (!r.ok) console.error('Aviso de venta falló', r.status, await r.text())
}
