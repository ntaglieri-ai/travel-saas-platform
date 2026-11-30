'use client'

import { Anchor } from 'lucide-react'
import { useState } from 'react'
import { cn } from '@/lib/utils'

type BrandLogoProps = {
  logoUrl: string | null
  name: string
  /** Classes for the logo image (height drives the size; width follows the aspect ratio). */
  className?: string
  /** Classes for the fallback anchor icon. */
  iconClassName?: string
}

/** The agency logo, or the original copper anchor when there is none or it fails to load. */
export function BrandLogo({ logoUrl, name, className, iconClassName }: BrandLogoProps) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null)

  if (!logoUrl || failedUrl === logoUrl) {
    return <Anchor className={cn('size-4 text-accent', iconClassName)} aria-hidden="true" />
  }

  return (
    // Agency logos come from arbitrary hosts, so a plain <img> avoids remotePatterns config.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={logoUrl}
      alt={`Logo ${name}`}
      className={cn('h-7 w-auto max-w-32 object-contain', className)}
      onError={() => setFailedUrl(logoUrl)}
    />
  )
}
