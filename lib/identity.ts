export const identityId = (id?: string | null) =>
  typeof id === 'string' && /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(id) ? id : ''
export const portalPath = (path: string, id?: string | null) => (identityId(id) ? path + '?agenzia=' + id : path)
