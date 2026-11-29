'use client'

import { useEffect } from 'react'
import { startCloudSync } from '@/lib/cloud-sync'

export function CloudSyncStarter() {
  useEffect(() => startCloudSync(), [])
  return null
}
