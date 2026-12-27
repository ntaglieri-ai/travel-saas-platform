import { examples } from '../esempi'
import { MatisMark } from '@/components/dashboard/matis-mark'
import { CalendarDays, UsersRound, ChevronDown } from 'lucide-react'
export const metadata = { title: 'Santorini in gruppo · Matis Travel' }
const days = [
  [
    'Sab 8',
    'Da Avezzano a Santorini',
    'Partenza in pullman da Avezzano per Fiumicino. Volo per Santorini e trasferimento in hotel.',
  ],
  [
    'Dom 9',
    'Alla scoperta di Fira',
    'Dopo la colazione, passeggiata tra le vie di Fira. Pomeriggio libero con vista sulla caldera.',
  ],
  [
    'Lun 10',
    'Il tramonto a Oia',
    'Visita guidata tra le case bianche di Oia. Tempo libero per il tramonto e rientro in hotel.',
  ],
  [
    'Mar 11',
    'Le spiagge vulcaniche',
    'Giornata libera. Per una passeggiata sul mare ti consigliamo il lungomare di Kamari.',
  ],
  [
    'Mer 12',
    'Rientro ad Avezzano',
    'Colazione, rilascio delle camere e trasferimento in aeroporto. Volo per Roma e ritorno ad Avezzano in pullman.',
  ],
]
export default function Trip() {
  return (
    <main className="mt-trip">
      <header>
        <MatisMark />
        <a href="/matis/area">Torna alla demo</a>
      </header>
      <section
        style={{
          backgroundImage: 'linear-gradient(180deg,transparent,#06293fef),url(' + examples[1].photo + ')',
        }}
      >
        <p>GRECIA · VIAGGIO DI GRUPPO</p>
        <h1>Santorini</h1>
        <div className="flex gap-2 items-center">
          <CalendarDays size={16} />8 – 12 maggio 2027 <UsersRound size={16} /> 2 persone
        </div>
      </section>
      <div className="mt-days">
        <h2>Il tuo programma</h2>
        {days.map(([day, title, description], i) => (
          <details key={day} open={i === 0}>
            <summary>
              <span>{day}</span>
              {title}
              <ChevronDown size={17} />
            </summary>
            <p>{description}</p>
          </details>
        ))}
        <small>Itinerario dimostrativo · Matis Travel, Avezzano</small>
      </div>
    </main>
  )
}
