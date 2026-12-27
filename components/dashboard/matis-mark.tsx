'use client'
import { useState } from 'react'
export function MatisMark() {
  const [unavailable, setUnavailable] = useState(false)
  return (
    <span className="matis-mark" role="img" aria-label="Matis Travel">
      MATIS TRAVEL
      {!unavailable && (
        <img
          alt=""
          referrerPolicy="no-referrer"
          onError={() => setUnavailable(true)}
          src="https://www.matistravel.it/portale/templates/themza_j15_61/images/banner1.jpg"
        />
      )}
    </span>
  )
}
