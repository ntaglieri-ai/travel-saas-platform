export const recoveryPath = '/recupero/nuova-password'

export function parseRecovery(hash: string) {
  const values = new URLSearchParams(hash.replace(/^#/, ''))
  if (values.has('error') || values.has('error_code') || values.get('type') !== 'recovery') return null
  const access_token = values.get('access_token')
  const refresh_token = values.get('refresh_token')
  return access_token && refresh_token ? { access_token, refresh_token } : null
}

export function passwordError(password: string, confirmation: string) {
  if (password.length < 8) return 'Usa almeno 8 caratteri.'
  if (password !== confirmation) return 'Le due password non coincidono.'
  return ''
}
