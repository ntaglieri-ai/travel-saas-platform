export const stages = ['Richiesta', 'Preventivo', 'Confermata', 'Persa']
const fold = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()

export function matchesClient(c: { name: string; phone: string | null; email: string | null }, q: string) {
  const text = fold([c.name, c.email, c.phone].join(' '))
  const digits = q.replace(/\D/g, '')
  if (digits && /^[+\d ().-]+$/.test(q) && c.phone?.replace(/\D/g, '').includes(digits)) return true
  return fold(q)
    .split(/\s+/)
    .every((word) => text.includes(word))
}

export function groupRequests<T extends { client_id: string; status: string }>(requests: T[], stage: string) {
  const grouped = new Map<string, T[]>()
  for (const r of requests) {
    if (stage && r.status !== stage) continue
    const list = grouped.get(r.client_id) ?? []
    list.push(r)
    grouped.set(r.client_id, list)
  }
  return grouped
}
