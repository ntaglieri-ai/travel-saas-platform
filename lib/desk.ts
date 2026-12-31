export const profileFields = {
  slogan: 'Slogan / Sottotitolo',
  address: 'Indirizzo sede fisica',
  email: 'Email assistenza clienti',
  whatsapp: 'WhatsApp Business con prefisso internazionale',
  instagram: 'Instagram (@profilo)',
  facebook: 'Pagina Facebook (HTTPS)',
  website: 'Sito web (HTTPS)',
}
export const portalFields = {
  air: '✈️ GDS Voli / Amadeus',
  hotel: '🏨 Bedbank & Hotel B2B',
  car: '🚗 Noleggio Auto & Transfer',
  insurance: '🛡️ Polizze & Visti',
}
export function secureUrl(input?: string) {
  if (!input) return undefined
  try {
    const u = new URL(input)
    if (u.protocol === 'https:' && !u.username && !u.password) return u.href
  } catch {}
  return undefined
}
export function waLink(phone: string, text: string, web = false) {
  let number = phone.replace(/[ ()\-.]/g, '').replace(/^00/, '+')
  if (/^3\d{8,9}$/.test(number)) number = '+39' + number
  if (!/^\+?[1-9]\d{7,14}$/.test(number)) return undefined
  const digits = number.replace(/^\+/, '')
  const base = web ? 'https://web.whatsapp.com/send?phone=' + digits + '&text=' : 'https://wa.me/' + digits + '?text='
  return base + encodeURIComponent(text)
}
export function itDate(date: string) {
  return date?.split('-').reverse().join('/') || '—'
}
export function expiry(date: string, today: string) {
  if (!date) return ''
  const days = (Date.parse(date) - Date.parse(today)) / 86400000
  return days < 0 ? 'Scaduto' : days <= 180 ? 'In scadenza' : 'Valido'
}
