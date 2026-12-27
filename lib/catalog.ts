export type Offer = {
  id: string
  title: string
  category: string
  destination: string
  description: string
  highlights: string | null
  days: number | null
  photo: string | null
  departure: string
  expires: string
  price: number
  seats: number | null
  status: string
}
export const categories = [
  'Mare & Relax',
  'Tour & Cultura',
  'Capitali & Weekend',
  'Viaggi di gruppo',
  'Viaggi di nozze',
  'Crociere',
  'Su misura',
  'Last minute',
  'Altro',
]
export const states = ['Pubblicata', 'Bozza', 'Scaduta', 'Esaurita', 'Archiviata']
export function stateOf(offer: Pick<Offer, 'status' | 'expires' | 'seats'>, today: string) {
  if (offer.status !== 'Pubblicata') return offer.status
  if (offer.expires < today) return 'Scaduta'
  return offer.seats === 0 ? 'Esaurita' : 'Pubblicata'
}
const fold = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
export function filterOffers(
  offers: Offer[],
  today: string,
  search: string,
  category: string,
  status: string,
  sort: string,
) {
  const words = fold(search).split(/\s+/)
  return offers
    .filter((o) => {
      if (category && category !== o.category) return false
      if (status && status !== stateOf(o, today)) return false
      const text = fold([o.title, o.destination, o.category, o.highlights, o.description].join(' '))
      return words.every((w) => text.includes(w))
    })
    .sort((a, b) =>
      sort === 'price'
        ? a.price - b.price
        : sort === 'expiry'
          ? a.expires.localeCompare(b.expires)
          : a.departure.localeCompare(b.departure),
    )
}
export function quote(price: number, people: number) {
  return Number.isInteger(people) && people > 0 ? ((Math.round(price * 100) * people) / 100).toFixed(2) : ''
}
export const euros = (amount: number) =>
  new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' }).format(amount)
