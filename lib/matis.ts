export const matis = {
  name: 'Matis Travel',
  primaryColor: '#0A3854',
  accentColor: '#C92C25',
  website: 'https://www.matistravel.it/portale/',
}
export const isMatis = (name: string) => /^matis\s*travel$/i.test(name.trim())
