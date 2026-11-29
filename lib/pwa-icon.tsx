import { ImageResponse } from 'next/og'

export const ICON_NAVY = '#0F172A'
export const ICON_COPPER = '#D97706'

/**
 * Navy tile with a copper anchor inside a fine ring. The emblem stays within the
 * central 60% so Android can crop it into any maskable shape without clipping.
 */
export function renderAppIcon(size: number) {
  const ring = Math.round(size * 0.6)
  const anchor = Math.round(size * 0.34)
  const ringStroke = Math.max(2, Math.round(size * 0.012))

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: ICON_NAVY,
        }}
      >
        <div
          style={{
            width: ring,
            height: ring,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: '50%',
            border: `${ringStroke}px solid ${ICON_COPPER}`,
          }}
        >
          <svg
            width={anchor}
            height={anchor}
            viewBox="0 0 24 24"
            fill="none"
            stroke={ICON_COPPER}
            strokeWidth={1.6}
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M12 22V8" />
            <path d="M5 12H2a10 10 0 0 0 20 0h-3" />
            <circle cx="12" cy="5" r="3" />
          </svg>
        </div>
      </div>
    ),
    { width: size, height: size },
  )
}
