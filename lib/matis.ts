export const matis = {
  name: 'Matis Travel',
  primaryColor: '#0A3854',
  accentColor: '#C92C25',
  website: 'https://www.matistravel.it/portale/',
}
export const isMatis = (name: string) => /^matis\s*travel$/i.test(name.trim())

// Pass only memberships already authorised by Supabase for this user.
export function matisMembership<T extends { name: string; agency_id: string }>(memberships: T[]) {
  const matches = memberships.filter((row) => isMatis(row.name))
  return matches.length === 1 ? matches[0] : null
}
