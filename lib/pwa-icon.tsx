import { ImageResponse } from 'next/og'
import { LUXURY_DEFAULT_COLORS } from '@/lib/agency'

export type IconColors = { logoUrl?: string | null; primaryColor: string; accentColor: string }

const LUXURY_ICON_COLORS: IconColors = {
  primaryColor: LUXURY_DEFAULT_COLORS.primary,
  accentColor: LUXURY_DEFAULT_COLORS.accent,
}

/**
 * Brand-primary tile with an accent anchor inside a fine ring (navy and copper by default).
 * The emblem stays within the central 60% so Android can crop it into any maskable shape.
 */
export function renderAppIcon(size: number, colors: IconColors = LUXURY_ICON_COLORS) {
  const { primaryColor: tile, accentColor: emblem } = colors
  const ring = Math.round(size * 0.6)
  const anchor = Math.round(size * 0.34)
  const ringStroke = Math.max(2, Math.round(size * 0.012))

  return new ImageResponse(
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: tile,
      }}
    >
      {colors.logoUrl && /^data:image\/(png|jpeg);base64,/.test(colors.logoUrl) ? (
        <img src={colors.logoUrl} alt="" width={ring} height={ring} style={{ objectFit: 'contain' }} />
      ) : (
        <div
          style={{
            width: ring,
            height: ring,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: '50%',
            border: `${ringStroke}px solid ${emblem}`,
          }}
        >
          <svg
            width={anchor}
            height={anchor}
            viewBox="0 0 24 24"
            fill="none"
            stroke={emblem}
            strokeWidth={1.6}
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M12 22V8" />
            <path d="M5 12H2a10 10 0 0 0 20 0h-3" />
            <circle cx="12" cy="5" r="3" />
          </svg>
        </div>
      )}
    </div>,
    {
      width: size,
      height: size,
      // Links carry ?v=<colors>, but the bare /icon-192 the service worker precaches must
      // not be cached as immutable, or a new brand would never reach it.
      headers: { 'Cache-Control': 'private, no-store' },
    },
  )
}
