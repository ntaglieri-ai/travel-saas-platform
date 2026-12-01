/**
 * Cover photos the agency can pick when creating a trip without its own image.
 * Hot-linked from Unsplash (free licence), credited where they are shown.
 */
export type TripCover = {
  id: string
  label: string
  url: string
  alt: string
  credit: string
}

const unsplash = (photo: string) => `https://images.unsplash.com/${photo}?auto=format&fit=crop&w=1600&q=80`

export const TRIP_COVERS: TripCover[] = [
  {
    id: 'citta',
    label: 'Città d’arte',
    url: unsplash('photo-1772202950305-2e6fee0b1ab3'),
    alt: 'Palazzi storici e un ponte in pietra sul fiume all’ora blu',
    credit: 'Thijs su Unsplash',
  },
  {
    id: 'mare',
    label: 'Mare',
    url: unsplash('photo-1655042490853-bbcbb76dedef'),
    alt: 'Acqua turchese e scogli chiari di una costa mediterranea vista dall’alto',
    credit: 'Shai Pal su Unsplash',
  },
  {
    id: 'montagna',
    label: 'Montagna',
    url: unsplash('photo-1762386084184-022a12e08b37'),
    alt: 'Lago alpino turchese tra prati e cime innevate',
    credit: 'Thierry Lemaitre su Unsplash',
  },
]

export const DEFAULT_TRIP_COVER = TRIP_COVERS[0]

/** The cover to show: the trip's own image, else the default one. */
export function resolveCover(coverUrl: string | null | undefined): { url: string; alt: string } {
  const preset = TRIP_COVERS.find((cover) => cover.url === coverUrl)
  if (preset) return preset
  if (coverUrl) return { url: coverUrl, alt: '' }
  return DEFAULT_TRIP_COVER
}
