import { TRIP_COVERS } from './trip-covers'

const santorini = [
  ['1530841377377-3ff06c0ca713', 'Oia al tramonto', 'Jonathan Gallegos'],
  ['1578345535735-09226fffe7d6', 'Cupole blu di Santorini', 'Julianna Arjes'],
  ['1630410594592-f7c33565f787', 'La caldera di Fira', 'Francesco La Corte'],
].map(([id, label, author]) => ({
  url: 'https://images.unsplash.com/photo-' + id + '?auto=format&fit=crop&w=1600&q=80',
  label, credit: author + ' su Unsplash',
}))

export function photoOptions(title: string) {
  return /\bsantorini\b/i.test(title) ? [...santorini, ...TRIP_COVERS] : TRIP_COVERS
}

export function proposalPhotos(title: string, selected?: string) {
  if (/\bsantorini\b/i.test(title) && (!selected || santorini.some(p => p.url === selected))) {
    return [...santorini].sort((a,b) => Number(b.url === selected) - Number(a.url === selected))
  }
  const cover = TRIP_COVERS.find(p => p.url === selected)
  if (cover) return [cover]
  if (selected) return [{ url: selected, label: title, credit: '' }]
  const category = /montagn|alpi|dolomiti|sci\b/i.test(title) ? 'montagna'
    : /spiaggia|mare|maldive|caraibi|sardegna|sicilia|grecia|zanzibar/i.test(title) ? 'mare' : ''
  return TRIP_COVERS.filter(p => p.id === category)
}
