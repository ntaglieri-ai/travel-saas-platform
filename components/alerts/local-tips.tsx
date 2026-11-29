import { Bike, CalendarOff, Coins, HandCoins, Recycle, TramFront, Umbrella, type LucideIcon } from 'lucide-react'
import { LOCAL_TIPS, type LocalTip } from '@/lib/trip-data'

const ICONS: Record<LocalTip['icon'], LucideIcon> = {
  transport: TramFront,
  weather: Umbrella,
  tipping: HandCoins,
  cash: Coins,
  sunday: CalendarOff,
  bottle: Recycle,
  bike: Bike,
}

export function LocalTips() {
  return (
    <section aria-labelledby="tips-title" className="flex flex-col gap-3">
      <h2 id="tips-title" className="font-serif text-3xl leading-none">
        Da sapere sul posto
      </h2>
      <ul className="grid gap-3 sm:grid-cols-2">
        {LOCAL_TIPS.map((tip) => {
          const Icon = ICONS[tip.icon]
          return (
            <li key={tip.id} className="flex flex-col gap-2 rounded-2xl border bg-card p-4">
              <p className="flex items-center gap-2 font-medium">
                <Icon className="size-4 text-accent" aria-hidden="true" />
                {tip.title}
              </p>
              <p className="text-sm leading-relaxed text-muted-foreground text-pretty">{tip.body}</p>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
