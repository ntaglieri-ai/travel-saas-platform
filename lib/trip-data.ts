export type ItemKind = 'trasporto' | 'hotel' | 'parcheggio' | 'prenotazione' | 'poi'

export type TransportItem = {
  id: string
  kind: 'trasporto'
  carrier: string
  number: string
  from: string
  to: string
  date: string
  departTime: string
  arriveTime: string
  code: string
  terminal: string
  notes: string
}

export type HotelItem = {
  id: string
  kind: 'hotel'
  name: string
  address: string
  checkInDate: string
  checkInTime: string
  checkOutDate: string
  checkOutTime: string
  code: string
  room: string
  notes: string
}

export type ParkingItem = {
  id: string
  kind: 'parcheggio'
  name: string
  address: string
  inDate: string
  inTime: string
  outDate: string
  outTime: string
  spot: string
  code: string
  notes: string
}

export type ReservationCategory = 'ristorante' | 'museo' | 'evento' | 'altro'

export type ReservationItem = {
  id: string
  kind: 'prenotazione'
  title: string
  category: ReservationCategory
  location: string
  date: string
  time: string
  code: string
  notes: string
}

export type PoiCategory = 'architettura' | 'cibo' | 'cultura' | 'notte' | 'altro'
export type PoiStatus = 'todo' | 'done'
export type PoiPriority = 'alta' | 'media'

export type PoiItem = {
  id: string
  kind: 'poi'
  name: string
  area: string
  category: PoiCategory
  priority: PoiPriority
  notes: string
  status?: PoiStatus
  sourceId?: string
}

export type TripItem = TransportItem | HotelItem | ParkingItem | ReservationItem | PoiItem
export type ScheduledItem = Exclude<TripItem, PoiItem>

export type TripSettings = { start: string; end: string }

export type CuratedPoi = {
  id: string
  name: string
  category: PoiCategory
  area: string
  address: string
  description: string
  tip: string
}

export const CURATED_POIS: CuratedPoi[] = [
  {
    id: 'poi-wunderland',
    name: 'Miniatur Wunderland',
    category: 'cultura',
    area: 'Speicherstadt',
    address: 'Kehrwieder 2-4, 20457 Hamburg',
    description:
      'Il plastico ferroviario più grande del mondo: aeroporti in miniatura, giorno e notte che si alternano ogni quindici minuti.',
    tip: 'Prenota online una fascia oraria serale: dopo le 19:00 c’è meno folla e la “notte” illumina le città.',
  },
  {
    id: 'poi-fischmarkt',
    name: 'Altonaer Fischmarkt',
    category: 'cibo',
    area: 'Altona',
    address: 'Große Elbstraße 9, 22767 Hamburg',
    description:
      'Il mercato del pesce della domenica mattina, dal 1703: banchi, venditori teatrali e musica nella Fischauktionshalle.',
    tip: 'Si tiene solo la domenica, circa dalle 5:00 alle 9:30. Arriva entro le 7:00 e fai colazione con un Fischbrötchen.',
  },
  {
    id: 'poi-elphi-plaza',
    name: 'Plaza dell’Elbphilharmonie',
    category: 'architettura',
    area: 'HafenCity',
    address: 'Elbphilharmonie Plaza, Hamburg',
    description:
      'La terrazza panoramica a 37 metri, tra il magazzino in mattoni e la vela di vetro di Herzog & de Meuron.',
    tip: 'Prenota il biglietto gratuito per la Plaza online in anticipo: eviti la coda e scegli la fascia del tramonto.',
  },
  {
    id: 'poi-speicherstadt',
    name: 'Speicherstadt e Chilehaus',
    category: 'architettura',
    area: 'Speicherstadt',
    address: 'Speicherstadt, Hamburg',
    description:
      'Il quartiere dei magazzini neogotici, patrimonio UNESCO, e il Chilehaus a forma di prua nel Kontorhausviertel.',
    tip: 'Torna dopo il tramonto: i ponti e le facciate si illuminano e il Wasserschloss è perfetto da fotografare.',
  },
  {
    id: 'poi-elbtunnel',
    name: 'Alter Elbtunnel',
    category: 'architettura',
    area: 'St. Pauli',
    address: 'St. Pauli Elbtunnel, Hamburg',
    description:
      'Il tunnel pedonale del 1911 sotto l’Elba, con ascensori d’epoca e piastrelle decorate.',
    tip: 'Attraversalo a piedi fino a Steinwerder: dall’altra sponda c’è la vista più bella sui Landungsbrücken.',
  },
  {
    id: 'poi-rathaus',
    name: 'Rathaus',
    category: 'architettura',
    area: 'Altstadt',
    address: 'Rathausmarkt 1, 20095 Hamburg',
    description: 'Il municipio neorinascimentale con 647 stanze, più grande di Buckingham Palace.',
    tip: 'Le visite guidate partono dall’atrio: chiedi se c’è un turno in inglese o tedesco lento, durano 40 minuti.',
  },
  {
    id: 'poi-kaffeeroesterei',
    name: 'Speicherstadt Kaffeerösterei',
    category: 'cibo',
    area: 'Speicherstadt',
    address: 'Kehrwieder 5, 20457 Hamburg',
    description: 'Torrefazione in un magazzino storico: caffè filtro, torte fatte in casa e profumo di chicchi tostati.',
    tip: 'Prendi una fetta di torta e un caffè filtro da asporto prima del Miniatur Wunderland, è a due passi.',
  },
  {
    id: 'poi-bruecke10',
    name: 'Brücke 10',
    category: 'cibo',
    area: 'Landungsbrücken',
    address: 'Brücke 10, Landungsbrücken, Hamburg',
    description: 'Il chiosco sul pontile per il Fischbrötchen più amato della città.',
    tip: 'Ordina il Bismarck (aringa marinata) o il Krabben se vuoi spendere qualcosa in più: entrambi da provare.',
  },
  {
    id: 'poi-franzbroetchen',
    name: 'Franzbrötchen da Bäckerei Junge',
    category: 'cibo',
    area: 'Ovunque in città',
    address: 'Bäckerei Junge Hamburg',
    description: 'La brioche amburghese alla cannella, schiacciata e caramellata: la colazione di ogni amburghese.',
    tip: 'Al mattino presto è ancora tiepida. Chiedi “mit Rosinen” se ti piace con l’uvetta.',
  },
  {
    id: 'poi-kunsthalle',
    name: 'Hamburger Kunsthalle',
    category: 'cultura',
    area: 'St. Georg',
    address: 'Glockengießerwall 5, 20095 Hamburg',
    description: 'Da Friedrich a Hockney: sette secoli di arte, con il “Viandante sul mare di nebbia” in sala.',
    tip: 'Il giovedì apre fino alle 21:00 ed è molto più tranquillo: ideale dopo cena.',
  },
  {
    id: 'poi-faehre62',
    name: 'Traghetto HVV linea 62',
    category: 'cultura',
    area: 'Landungsbrücken → Finkenwerder',
    address: 'Landungsbrücken Brücke 3, Hamburg',
    description: 'Il giro del porto “da locali”: container, gru e il Museumshafen Övelgönne dall’acqua.',
    tip: 'È incluso nel biglietto giornaliero HVV: costa una frazione delle crociere turistiche. Siediti sul ponte superiore.',
  },
  {
    id: 'poi-weihnachtsmarkt',
    name: 'Mercatino di Natale al Rathausmarkt',
    category: 'cultura',
    area: 'Altstadt',
    address: 'Rathausmarkt, 20095 Hamburg',
    description: 'Artigianato, vin brulé e la slitta di Babbo Natale che sorvola il mercato tre volte al giorno.',
    tip: 'La tazza del Glühwein ha un deposito di qualche euro: tienila come ricordo o restituiscila al banco.',
  },
  {
    id: 'poi-leLion',
    name: 'Le Lion — Bar de Paris',
    category: 'notte',
    area: 'Altstadt',
    address: 'Rathausstraße 3, 20095 Hamburg',
    description: 'Il cocktail bar dove è nato il Gin Basil Smash. Atmosfera intima, porta chiusa: si suona il campanello.',
    tip: 'Arriva prima delle 21:00 nei weekend, non si prenota e i posti sono pochi.',
  },
  {
    id: 'poi-reeperbahn',
    name: 'Reeperbahn e Große Freiheit',
    category: 'notte',
    area: 'St. Pauli',
    address: 'Große Freiheit 36, 22767 Hamburg',
    description: 'La via dove suonavano i Beatles: club leggendari, musica dal vivo e locali aperti fino all’alba.',
    tip: 'Parti dal Beatles-Platz per una foto, poi scegli il concerto della sera al Docks o al Mojo Club.',
  },
  {
    id: 'poi-clouds',
    name: 'Clouds — Heaven’s Bar',
    category: 'notte',
    area: 'St. Pauli',
    address: 'Reeperbahn 1, 20359 Hamburg',
    description: 'Al 23° piano delle Tanzende Türme, con vista sul porto e sulle luci della città.',
    tip: 'Prenota online per la fascia delle 18:00: vedi il porto al crepuscolo senza attese.',
  },
]

export type LocalTip = {
  id: string
  title: string
  body: string
  icon: 'transport' | 'weather' | 'tipping' | 'cash' | 'sunday' | 'bottle' | 'bike'
}

export const LOCAL_TIPS: LocalTip[] = [
  {
    id: 'hvv',
    icon: 'transport',
    title: 'Trasporti HVV',
    body: 'Scarica l’app “hvv switch” e acquista la Tageskarte o la Hamburg Card: metro, bus e traghetti del porto sono inclusi. Si valida solo l’acquisto, non ci sono tornelli.',
  },
  {
    id: 'meteo',
    icon: 'weather',
    title: 'Meteo di dicembre',
    body: 'Tra 1 e 6 °C, vento dall’Elba e pioggia frequente. Porta una giacca impermeabile con cappuccio e scarpe chiuse: gli ombrelli soffrono il vento.',
  },
  {
    id: 'mance',
    icon: 'tipping',
    title: 'Mance',
    body: 'Si lascia il 5–10% o si arrotonda. Comunica il totale al cameriere mentre paghi (“Machen Sie 30”), invece di lasciare monete sul tavolo.',
  },
  {
    id: 'contanti',
    icon: 'cash',
    title: 'Contanti a portata',
    body: 'Molti bar e chioschi accettano solo contanti: cerca il cartello “Nur Barzahlung”. Tieni sempre 20–30 € in tasca.',
  },
  {
    id: 'domenica',
    icon: 'sunday',
    title: 'Domenica',
    body: 'I negozi sono chiusi. È il giorno perfetto per Fischmarkt, musei e passeggiate sull’Elba.',
  },
  {
    id: 'pfand',
    icon: 'bottle',
    title: 'Pfand',
    body: 'Bottiglie e lattine hanno un deposito (fino a 0,25 €). Restituiscile alle macchinette dei supermercati per riaverlo.',
  },
  {
    id: 'bici',
    icon: 'bike',
    title: 'Piste ciclabili',
    body: 'Le corsie rosse sui marciapiedi sono per le bici: le biciclette vanno veloci e non rallentano. Cammina sul lato grigio.',
  },
]

export const PRE_DEPARTURE_CHECKLIST = [
  { id: 'documento', label: 'Carta d’identità valida per l’espatrio o passaporto' },
  { id: 'tessera', label: 'Tessera sanitaria europea (TEAM)' },
  { id: 'checkin', label: 'Check-in online del volo e carta d’imbarco sul telefono' },
  { id: 'hvv', label: 'App hvv switch installata e pagamento impostato' },
  { id: 'giacca', label: 'Giacca impermeabile, sciarpa e scarpe chiuse' },
  { id: 'contanti', label: 'Un po’ di contanti in euro' },
  { id: 'elphi', label: 'Biglietto gratuito per la Plaza dell’Elbphilharmonie' },
]
