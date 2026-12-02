// Seguimiento de pedidos: etapas, transportadoras y tiempos.
// Lo usan el panel, la página del pedido y los correos del servidor.

// Etapas después del pago ('' = recién pagado).
export const STAGES = {
  '': 'Pagado',
  produccion: 'En producción',
  enviado: 'Enviado',
  entregado: 'Entregado',
}

// Ninguna transportadora permite abrir el rastreo con la guía ya puesta:
// el cliente copia el número y lo pega en su página.
export const CARRIERS = {
  coordinadora: { label: 'Coordinadora', url: 'https://coordinadora.com/rastreo/rastreo-de-guia/' },
  servientrega: { label: 'Servientrega', url: 'https://www.servientrega.com/wps/portal/rastreo-envio' },
  interrapidisimo: { label: 'Interrapidísimo', url: 'https://www.interrapidisimo.com/' },
  otra: { label: 'Otra transportadora', url: '' },
}

export const carrierLabel = (o) => (o.carrier === 'otra' ? o.carrierName : CARRIERS[o.carrier]?.label) || 'la transportadora'

// Producción: 3 a 5 días hábiles; pedidos de más de 10 prendas, 6 a 8.
export const productionDays = (items) => (items.reduce((s, i) => s + (i.qty || 1), 0) > 10 ? '6 a 8' : '3 a 5')

// Tiempo aproximado de la transportadora después del envío.
export const transitDays = (buyer) =>
  buyer?.department === 'Bogotá D.C.' ? '1 a 2 días hábiles' : '2 a 4 días hábiles (municipios alejados, hasta 8)'

// Número del cliente para WhatsApp (Colombia): 57 + 10 dígitos.
export function whatsappNumber(phone) {
  const d = String(phone || '').replace(/\D/g, '')
  if (/^3\d{9}$/.test(d)) return '57' + d
  if (/^573\d{9}$/.test(d)) return d
  return null
}
