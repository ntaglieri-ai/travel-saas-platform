'use client'

export function notificationsSupported() {
  return typeof window !== 'undefined' && 'Notification' in window
}

export async function sendNotification(title: string, body: string, tag?: string) {
  if (!notificationsSupported() || Notification.permission !== 'granted') return false
  const options: NotificationOptions = { body, tag, icon: '/icon-192', badge: '/icon-192' }

  try {
    const registration = await navigator.serviceWorker?.getRegistration()
    if (registration) {
      await registration.showNotification(title, options)
      return true
    }
  } catch {
    // Fall through to the page-level Notification API.
  }

  try {
    new Notification(title, options)
    return true
  } catch {
    return false
  }
}
