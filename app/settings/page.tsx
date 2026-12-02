import { redirect } from 'next/navigation'

/** The old settings page: brand configuration now lives in the back office. */
export default function SettingsPage() {
  redirect('/dashboard/branding')
}
