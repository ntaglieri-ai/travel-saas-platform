// Only recognise explicit day headings. Preserve introductions and free-form text.
export function itinerary(program: string) {
  const sections: { title: string; lines: string[] }[] = [{ title: '', lines: [] }]
  for (const line of program.split(/\r?\n/)) {
    if (/^\s*(?:giorno\s+\d+|\d+\s*[°º]?\s*giorno)(?=$|[\s.:–—-])/i.test(line)) {
      sections.push({ title: line.trim(), lines: [] })
    } else {
      sections[sections.length - 1].lines.push(line)
    }
  }
  return sections.map(({ title, lines }) => ({ title, text: lines.join('\n').trim() }))
    .filter(part => part.title || part.text)
}
