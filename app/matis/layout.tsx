import '../dashboard/desk.css'
import './matis.css'
import { matis } from '@/lib/matis'
import { brandCssVars } from '@/lib/brand-colors'
export const metadata = {
  title: 'Matis Travel · Avezzano',
  applicationName: 'Matis Travel',
  description: 'Proposte e programmi di viaggio di Matis Travel, Avezzano.',
  robots: { index: false, follow: false },
  appleWebApp: { title: 'Matis Travel' },
  icons: {
    icon: 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"%3E%3Crect width="32" height="32" fill="%230a3854" rx="8"/%3E%3Ctext x="5" y="24" font-size="23" fill="white"%3EM%3C/text%3E%3C/svg%3E',
  },
}
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="matis-site" style={brandCssVars(matis)}>
      {children}
    </div>
  )
}
