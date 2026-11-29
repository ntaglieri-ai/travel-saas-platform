import type { ItemKind } from '@/lib/trip-data'

type ParsedKind = Exclude<ItemKind, 'poi'>

export type ParseResult = {
  kind: ParsedKind | null
  values: Record<string, string>
}

const MONTHS: Record<string, number> = {}
const monthNames: [number, string[]][] = [
  [1, ['gennaio', 'gen', 'january', 'jan', 'januar', 'jänner']],
  [2, ['febbraio', 'feb', 'february', 'februar']],
  [3, ['marzo', 'mar', 'march', 'märz', 'maerz', 'mär']],
  [4, ['aprile', 'apr', 'april']],
  [5, ['maggio', 'mag', 'may', 'mai']],
  [6, ['giugno', 'giu', 'june', 'jun', 'juni']],
  [7, ['luglio', 'lug', 'july', 'jul', 'juli']],
  [8, ['agosto', 'ago', 'august', 'aug']],
  [9, ['settembre', 'set', 'sett', 'september', 'sep', 'sept']],
  [10, ['ottobre', 'ott', 'october', 'oct', 'oktober', 'okt']],
  [11, ['novembre', 'nov', 'november']],
  [12, ['dicembre', 'dic', 'december', 'dec', 'dezember', 'dez']],
]
for (const [month, names] of monthNames) for (const name of names) MONTHS[name] = month

const AIRPORTS: Record<string, string> = {
  HAM: 'Amburgo',
  MXP: 'Milano Malpensa',
  LIN: 'Milano Linate',
  BGY: 'Bergamo Orio al Serio',
  FCO: 'Roma Fiumicino',
  CIA: 'Roma Ciampino',
  VCE: 'Venezia Marco Polo',
  TSF: 'Treviso',
  BLQ: 'Bologna',
  FLR: 'Firenze',
  PSA: 'Pisa',
  NAP: 'Napoli',
  TRN: 'Torino',
  VRN: 'Verona',
  CTA: 'Catania',
  PMO: 'Palermo',
  BRI: 'Bari',
  CAG: 'Cagliari',
  GOA: 'Genova',
  FRA: 'Francoforte',
  MUC: 'Monaco di Baviera',
  BER: 'Berlino',
  DUS: 'Düsseldorf',
  ZRH: 'Zurigo',
  VIE: 'Vienna',
  AMS: 'Amsterdam',
  CDG: 'Parigi CDG',
  LHR: 'Londra Heathrow',
  CPH: 'Copenaghen',
}

const CARRIERS = [
  'Lufthansa',
  'Eurowings',
  'Ryanair',
  'easyJet',
  'ITA Airways',
  'KLM',
  'Air France',
  'Swiss',
  'Austrian',
  'SAS',
  'British Airways',
  'Condor',
  'Wizz Air',
  'Vueling',
  'Volotea',
  'Deutsche Bahn',
  'Trenitalia',
  'Italo',
  'FlixBus',
  'ÖBB',
]

const AIRLINE_CODES: Record<string, string> = {
  LH: 'Lufthansa',
  EW: 'Eurowings',
  FR: 'Ryanair',
  U2: 'easyJet',
  AZ: 'ITA Airways',
  KL: 'KLM',
  AF: 'Air France',
  LX: 'Swiss',
  OS: 'Austrian',
  SK: 'SAS',
  BA: 'British Airways',
  DE: 'Condor',
  W6: 'Wizz Air',
  VY: 'Vueling',
  V7: 'Volotea',
}

type Match = { value: string; index: number; end: number }

const pad = (n: number) => String(n).padStart(2, '0')

function toIso(year: number, month: number, day: number) {
  if (month < 1 || month > 12 || day < 1 || day > 31) return null
  const date = new Date(year, month - 1, day)
  if (date.getMonth() !== month - 1) return null
  return `${year}-${pad(month)}-${pad(day)}`
}

function normalizeYear(raw: string | undefined, fallback: number) {
  if (!raw) return fallback
  const n = Number(raw)
  return n < 100 ? 2000 + n : n
}

function findDates(text: string, fallbackYear: number): Match[] {
  const found: Match[] = []
  const add = (iso: string | null, index: number, length: number) => {
    if (iso) found.push({ value: iso, index, end: index + length })
  }

  for (const m of text.matchAll(/\b(20\d{2})-(\d{1,2})-(\d{1,2})\b/g)) {
    add(toIso(Number(m[1]), Number(m[2]), Number(m[3])), m.index, m[0].length)
  }
  for (const m of text.matchAll(/\b(\d{1,2})[./](\d{1,2})[./](\d{4}|\d{2})\b/g)) {
    add(toIso(normalizeYear(m[3], fallbackYear), Number(m[2]), Number(m[1])), m.index, m[0].length)
  }
  for (const m of text.matchAll(/\b(\d{1,2})\.?\s+(?:di\s+)?([a-zäöü]{3,10})\.?,?(?:\s+(\d{4}))?/gi)) {
    const month = MONTHS[m[2].toLowerCase()]
    if (month) add(toIso(normalizeYear(m[3], fallbackYear), month, Number(m[1])), m.index, m[0].length)
  }
  for (const m of text.matchAll(/\b([a-z]{3,9})\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{4})\b/gi)) {
    const month = MONTHS[m[1].toLowerCase()]
    if (month) add(toIso(Number(m[3]), month, Number(m[2])), m.index, m[0].length)
  }

  found.sort((a, b) => a.index - b.index)
  return found.filter((match, i) => !found.some((other, j) => j < i && other.index <= match.index && other.end >= match.end))
}

function findTimes(text: string, blocked: Match[]): Match[] {
  const found: Match[] = []
  for (const m of text.matchAll(/\b([01]?\d|2[0-3])[:.]([0-5]\d)\s*(am|pm|a\.m\.|p\.m\.)?(?![.\d])/gi)) {
    const index = m.index
    const end = index + m[0].length
    if (blocked.some((b) => index < b.end && end > b.index)) continue
    let hours = Number(m[1])
    const suffix = m[3]?.toLowerCase().replace(/\./g, '')
    if (suffix === 'pm' && hours < 12) hours += 12
    if (suffix === 'am' && hours === 12) hours = 0
    found.push({ value: `${pad(hours)}:${m[2]}`, index, end })
  }
  return found
}

/** Returns the first match located on a line containing one of the keywords, or on the line right after it. */
function nearKeyword(text: string, matches: Match[], keywords: RegExp) {
  const lines = text.split('\n')
  let offset = 0
  const starts = lines.map((line) => {
    const start = offset
    offset += line.length + 1
    return start
  })
  for (let i = 0; i < lines.length; i++) {
    const hit = keywords.exec(lines[i])
    if (!hit) continue
    const from = starts[i] + hit.index
    const to = (starts[i + 2] ?? text.length + 1) - 1
    const match = matches.find((m) => m.index >= from && m.index < to)
    if (match) return match.value
  }
  return undefined
}

function findCode(text: string) {
  const labelled =
    /(?:pnr|codice(?:\s+di)?\s+(?:prenotazione|conferma|biglietto)|numero\s+(?:di\s+)?(?:prenotazione|conferma|biglietto)|n(?:\.|um\.?|°|º)\s*(?:di\s+)?(?:prenotazione|conferma)|booking\s+(?:reference|code|number|id|ref\.?)|confirmation\s+(?:number|code|no\.?|#)|reservation\s+(?:number|code|id)|buchungs(?:nummer|code)|bestätigungsnummer|reservierungsnummer|riferimento(?:\s+prenotazione)?|ticket\s+(?:number|code)|conferma\s*[:#]|confirmation\s*[:#]|reference\s*[:#])\s*(?:è|is)?\s*[:#.]?\s*([A-Z0-9][A-Z0-9-]{3,19})\b/gi
  for (const match of text.matchAll(labelled)) {
    const code = match[1]
    if (/\d/.test(code) || code === code.toUpperCase()) return code.toUpperCase()
  }
  const pnr = /\b(?=[A-Z0-9]{6}\b)(?=[A-Z0-9]*\d)(?=[A-Z0-9]*[A-Z])[A-Z0-9]{6}\b/.exec(text)
  return pnr?.[0]
}

const cleanLine = (line: string) =>
  line
    .replace(/^[\s*•\-–>|]+/, '')
    .replace(/\s+/g, ' ')
    .trim()

function labelledValue(text: string, labels: string) {
  const match = new RegExp(`^\\s*(?:${labels})\\s*[:\\-–]\\s*(.+)$`, 'im').exec(text)
  return match ? cleanLine(match[1]) : undefined
}

function findAddress(text: string) {
  const labelled = labelledValue(text, 'indirizzo|address|adresse|anschrift|luogo|location|dove')
  if (labelled) return labelled
  const german =
    /[A-ZÄÖÜ][\wäöüß.\-]*(?:[ \t][\wäöüß.\-]+)*?(?:straße|strasse|str\.|weg|platz|allee|damm|kai|ufer|chaussee|gasse|brücke|markt|wall|deich|stieg|twiete)\s*\d+[a-z]?(?:\s*[-–]\s*\d+)?(?:,?\s*\d{5}\s+[A-ZÄÖÜ][\wäöü]+)?/.exec(
      text,
    )
  if (german) return cleanLine(german[0])
  const italian = /\b(?:via|viale|piazza|piazzale|corso|largo)\s+[^\n,]{2,40},?\s*\d+[a-z]?(?:,?\s*\d{5}\s+[A-Z][\wà-ù]+)?/i.exec(text)
  if (italian) return cleanLine(italian[0])
  const postcode = /^.*\b\d{5}\s+(?:Hamburg|Amburgo)\b.*$/im.exec(text)
  return postcode ? cleanLine(postcode[0]) : undefined
}

function findLine(text: string, pattern: RegExp, maxLength = 60) {
  for (const raw of text.split('\n')) {
    const line = cleanLine(raw)
    if (!line || !pattern.test(line)) continue
    const segment = line.split(/\s[-–—|·]\s/).find((part) => pattern.test(part)) ?? line
    if (segment.length <= maxLength) return segment.replace(/^[^:]{1,20}:\s*/, '')
  }
  return undefined
}

function detectKind(text: string): ParsedKind | null {
  const score = (pattern: RegExp, weight = 1) => (text.match(pattern)?.length ?? 0) * weight
  const scores: Record<ParsedKind, number> = {
    trasporto:
      score(/\b(volo|voli|flight|flug|boarding|imbarco|carta d.imbarco|gate|terminal|bagaglio|baggage|airline|aeroporto|airport|treno|train|zug|binario|gleis|carrozza|wagen|stazione|bahnhof)\b/gi) +
      score(/\b(pnr|e-ticket)\b/gi, 2) +
      score(/\b(?:LH|EW|FR|U2|AZ|KL|AF|LX|OS|SK|BA|W6|VY|V7|ICE|IC|EC)\s?\d{2,4}\b/g, 2),
    hotel:
      score(/\b(hotel|hostel|ostello|alloggio|struttura|apartment|appartamento|aparthotel|soggiorno|unterkunft|zimmer|camera|room|suite)\b/gi) +
      score(/\b(notti|nights|nächte|übernachtung)\b/gi, 2) +
      score(/check[\s-]?out/gi, 2) +
      score(/booking\.com|airbnb|expedia/gi, 2),
    parcheggio:
      score(/\b(parcheggio|parking|parkhaus|parkplatz|garage|targa|kennzeichen|sosta|navetta|shuttle|stellplatz)\b/gi, 2),
    prenotazione:
      score(/\b(ristorante|restaurant|trattoria|bistro|brasserie|tavolo|table|tisch|coperti|museo|museum|biglietto|ticket|evento|event|concerto|konzert|tour|visita|ingresso|eintritt|spettacolo|musical|theater)\b/gi) +
      score(/\b\d{1,2}\s*(?:persone|people|guests|ospiti|coperti|personen|pax)\b/gi, 2),
  }
  const [best, value] = (Object.entries(scores) as [ParsedKind, number][]).sort((a, b) => b[1] - a[1])[0]
  return value >= 2 ? best : null
}

function findTransport(text: string, dates: Match[], times: Match[]) {
  const values: Record<string, string> = {}

  const flight = /\b(LH|EW|FR|U2|AZ|KL|AF|LX|OS|SK|BA|DE|W6|VY|V7|ICE|IC|EC|RJ|NJ)\s?(\d{2,4})\b/.exec(text)
  if (flight) values.number = `${flight[1]} ${flight[2]}`

  const carrier = CARRIERS.find((name) => new RegExp(`\\b${name}\\b`, 'i').test(text))
  if (carrier) values.carrier = carrier
  else if (flight && AIRLINE_CODES[flight[1]]) values.carrier = AIRLINE_CODES[flight[1]]
  else if (flight && /^(ICE|IC|EC)$/.test(flight[1])) values.carrier = 'Deutsche Bahn'

  const airport = (code: string) => (AIRPORTS[code] ? `${AIRPORTS[code]} (${code})` : code)
  const route = /\b([A-Z]{3})\s*(?:→|->|–|—|>|-|to|a|nach)\s*([A-Z]{3})\b/.exec(text)
  const codes = [...text.matchAll(/\(([A-Z]{3})\)/g)].map((m) => m[1])
  const from = labelledValue(text, 'da|from|partenza da|von|abflug|departure')
  const to = labelledValue(text, 'a|to|arrivo a|nach|ankunft|arrival|destinazione')
  if (route && route[1] !== route[2]) {
    values.from = airport(route[1])
    values.to = airport(route[2])
  } else if (codes.length >= 2) {
    values.from = airport(codes[0])
    values.to = airport(codes[1])
  }
  if (!values.from && from) values.from = from
  if (!values.to && to) values.to = to

  if (dates[0]) values.date = dates[0].value
  const depart = nearKeyword(text, times, /partenza|departure|abflug|abfahrt|decollo|parte alle|dep\b/i)
  const arrive = nearKeyword(text, times, /arrivo|arrival|ankunft|atterraggio|arr\b/i)
  values.departTime = depart ?? times[0]?.value ?? ''
  values.arriveTime = arrive && arrive !== values.departTime ? arrive : (times.find((t) => t.value !== values.departTime)?.value ?? '')

  const terminal = /\bterminal\s*([A-Z0-9]{1,3})\b/i.exec(text)
  const gate = /\bgate\s*([A-Z]?\d{1,3}[A-Z]?)\b/i.exec(text)
  const seat = /\b(?:posto|seat|sitzplatz)\s*[:#]?\s*(\d{1,3}[A-K]?)\b/i.exec(text)
  values.terminal = [terminal && `T${terminal[1].toUpperCase()}`, gate && gate[1].toUpperCase()].filter(Boolean).join(' · ')
  if (seat) values.notes = `Posto ${seat[1]}`
  return values
}

function findHotel(text: string, dates: Match[], times: Match[]) {
  const checkInDate = nearKeyword(text, dates, /check[\s-]?in|arrivo|arrival|anreise|dal\b|from\b/i) ?? dates[0]?.value
  const checkOutDate =
    nearKeyword(text, dates, /check[\s-]?out|partenza|departure|abreise|al\b|until\b|bis\b/i) ??
    dates.find((d) => d.value !== checkInDate)?.value
  const room = /\b(?:camera|room|zimmer)\s*(?:n\.?|nr\.?|no\.?|#)?\s*:?\s*(\d{1,5})\b/i.exec(text)
  return {
    name:
      labelledValue(text, 'hotel|struttura|property|alloggio|unterkunft') ??
      findLine(text, /\b(hotel|hostel|ostello|aparthotel|apartments?|suites?|resort|motel|inn)\b/i),
    address: findAddress(text),
    checkInDate,
    checkOutDate,
    checkInTime: nearKeyword(text, times, /check[\s-]?in|arrivo|anreise/i),
    checkOutTime: nearKeyword(text, times, /check[\s-]?out|partenza|abreise/i),
    room: room?.[1],
  }
}

function findParking(text: string, dates: Match[], times: Match[]) {
  const inDate = nearKeyword(text, dates, /ingresso|entrata|arrivo|entry|einfahrt|dal\b|from\b/i) ?? dates[0]?.value
  const outDate =
    nearKeyword(text, dates, /uscita|ritiro|partenza|exit|ausfahrt|al\b|until\b/i) ??
    dates.find((d) => d.value !== inDate)?.value
  const plate = /\b[A-Z]{2}\s?\d{3}\s?[A-Z]{2}\b/.exec(text)
  const price = /(?:totale|total|prezzo|importo|gesamt|preis)\s*:?\s*(€\s?\d+(?:[.,]\d{2})?|\d+(?:[.,]\d{2})?\s?(?:€|eur))/i.exec(text)
  return {
    name: labelledValue(text, 'parcheggio|parking|parkhaus') ?? findLine(text, /\b(parcheggio|parking|parkhaus|garage|park\s?&\s?fly)\b/i),
    address: findAddress(text),
    inDate,
    inTime: nearKeyword(text, times, /ingresso|entrata|arrivo|entry|einfahrt/i) ?? times[0]?.value,
    outDate,
    outTime: nearKeyword(text, times, /uscita|ritiro|exit|ausfahrt/i) ?? times[1]?.value,
    spot: /\b(?:posto|stellplatz|spot|piano|level)\s*[:#]?\s*([A-Z]?-?\d{1,4}[A-Z]?)\b/i.exec(text)?.[0],
    plate: plate?.[0].replace(/\s/g, ''),
    notes: price ? `Tariffa: ${price[1]}` : undefined,
  }
}

function findReservation(text: string, dates: Match[], times: Match[]) {
  const people = /\b(\d{1,2})\s*(?:persone|people|guests|ospiti|coperti|personen|pax)\b/i.exec(text)
  const lower = text.toLowerCase()
  const category = /ristorante|restaurant|trattoria|tavolo|table|tisch|bistro|brasserie/.test(lower)
    ? 'ristorante'
    : /museo|museum|mostra|galleria|kunsthalle/.test(lower)
      ? 'museo'
      : /concerto|konzert|evento|event|spettacolo|musical|theater|elbphilharmonie|tour/.test(lower)
        ? 'evento'
        : 'altro'
  const venue = /\b(?:ristorante|restaurant|trattoria|bistro|brasserie|museo|museum)\s+[A-ZÄÖÜ][^\n,.!]{2,40}/i.exec(text)
  const presso = /\b(?:presso|at|bei|da)\s+([A-ZÄÖÜ][^\n,.!]{2,40})/.exec(text)
  return {
    title:
      labelledValue(text, 'ristorante|restaurant|evento|event|museo|museum|nome|name') ??
      (venue ? cleanLine(venue[0]).split(/\s[-–—|·]\s/)[0] : undefined) ??
      (presso ? cleanLine(presso[1]) : undefined) ??
      findLine(text, /\b(ristorante|restaurant|trattoria|bistro|café|museo|museum|tour|konzert|concerto)\b/i),
    category,
    location: findAddress(text),
    date: dates[0]?.value,
    time: nearKeyword(text, times, /\bore\b|alle|time|uhr|orario|um\b/i) ?? times[0]?.value,
    notes: people ? `Tavolo per ${people[1]} persone` : undefined,
  }
}

export function parseConfirmation(text: string, activeKind: ItemKind, fallbackYear: number): ParseResult {
  const normalized = text.replace(/\r/g, '').replace(/[\u00a0\u2009\u202f]/g, ' ')
  const dates = findDates(normalized, fallbackYear)
  const times = findTimes(normalized, dates)
  const detected = detectKind(normalized)
  const kind: ParsedKind | null = detected ?? (activeKind === 'poi' ? null : activeKind)

  if (!kind) return { kind: null, values: {} }

  const byKind = {
    trasporto: () => findTransport(normalized, dates, times),
    hotel: () => findHotel(normalized, dates, times),
    parcheggio: () => findParking(normalized, dates, times),
    prenotazione: () => findReservation(normalized, dates, times),
  }[kind]()

  const values: Record<string, string> = {}
  const code = findCode(normalized)
  if (code) values.code = code
  for (const [key, value] of Object.entries(byKind)) {
    if (value && String(value).trim()) values[key] = String(value).trim()
  }
  if (values.plate) {
    if (!values.code) values.code = values.plate
    else values.notes = [`Targa ${values.plate}`, values.notes].filter(Boolean).join(' · ')
    delete values.plate
  }

  return { kind, values }
}
