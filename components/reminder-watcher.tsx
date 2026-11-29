'use client'

import { useEffect } from 'react'
import { toast } from 'sonner'
import { sendNotification } from '@/lib/notify'
import { notifiedStore } from '@/lib/storage'
import { formatRelative, useNow } from '@/lib/time'
import { dueReminders, entryLocation, entryReminderTitle, type TimelineEntry } from '@/lib/timeline'

const reminderKey = (entry: TimelineEntry) => `${entry.key}@${entry.date}T${entry.time}`

export function ReminderWatcher({ entries }: { entries: TimelineEntry[] }) {
  const now = useNow()

  useEffect(() => {
    if (now === null) return
    const due = dueReminders(entries, now)
    if (due.length === 0) return

    const alreadyNotified = new Set(notifiedStore.get())
    const fresh = due.filter((entry) => !alreadyNotified.has(reminderKey(entry)))
    if (fresh.length === 0) return

    for (const entry of fresh) {
      const title = `${entryReminderTitle(entry)} ${formatRelative(entry.at - now)}`
      const body = [entry.time, entryLocation(entry)].filter(Boolean).join(' · ')
      toast(title, { description: body, duration: 8000 })
      void sendNotification(title, body, entry.key)
    }

    notifiedStore.set((prev) => [...(prev || []).slice(-100), ...(fresh || []).map(reminderKey)])
  }, [entries, now])

  return null
}
