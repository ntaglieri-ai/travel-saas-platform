import { ArrowRight } from 'lucide-react'
import Image from 'next/image'

type ExploreHubCardProps = {
  title: string
  eyebrow: string
  description: string
  image: string
  imageAlt: string
  onOpen: () => void
  priority?: boolean
}

export function ExploreHubCard({ title, eyebrow, description, image, imageAlt, onOpen, priority }: ExploreHubCardProps) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className="group relative isolate flex aspect-[3/2] w-full flex-col justify-end overflow-hidden rounded-3xl text-left shadow-[0_18px_40px_-24px_rgba(15,23,42,0.6)] outline-none transition-transform duration-300 ease-out focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-background active:scale-[0.98] sm:aspect-[16/10]"
    >
      <Image
        src={image}
        alt={imageAlt}
        fill
        priority={priority}
        sizes="(min-width: 672px) 640px, 100vw"
        className="-z-10 object-cover transition-transform duration-700 ease-out group-hover:scale-105"
      />
      <span
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-gradient-to-t from-primary via-primary/55 to-transparent"
      />

      <span className="flex items-end justify-between gap-4 p-6">
        <span className="flex min-w-0 flex-col gap-2 text-primary-foreground">
          <span className="w-fit rounded-full bg-accent px-3 py-1 text-xs font-semibold tracking-wide text-accent-foreground tabular-nums">
            {eyebrow}
          </span>
          <span className="font-serif text-4xl leading-none text-balance">{title}</span>
          <span className="text-sm leading-relaxed text-primary-foreground/80 text-pretty">{description}</span>
        </span>
        <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-primary-foreground text-primary transition-transform duration-300 group-hover:translate-x-1">
          <ArrowRight className="size-5" aria-hidden="true" />
        </span>
      </span>
    </button>
  )
}
