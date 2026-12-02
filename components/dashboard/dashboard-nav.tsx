'use client'

import { Luggage, Palette } from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'

const LINKS = [
  { href: '/dashboard', label: 'I miei Viaggi', icon: Luggage },
  { href: '/dashboard/branding', label: 'Brand & White-Label', icon: Palette },
]

export function DashboardNav({ className }: { className?: string }) {
  const pathname = usePathname()

  return (
    <nav aria-label="Gestionale" className={cn('flex gap-1', className)}>
      {LINKS.map(({ href, label, icon: Icon }) => {
        const active = href === '/dashboard' ? pathname === href : pathname.startsWith(href)
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'flex shrink-0 items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors',
              active
                ? 'bg-primary-foreground/10 text-primary-foreground'
                : 'text-primary-foreground/65 hover:bg-primary-foreground/5 hover:text-primary-foreground',
            )}
          >
            <Icon className={cn('size-4', active && 'text-accent')} aria-hidden="true" />
            {label}
          </Link>
        )
      })}
    </nav>
  )
}
