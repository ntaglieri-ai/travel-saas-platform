export function proposalMessage(title: string, confirmation: boolean, agency: string) {
  const name = title.replace(/[\r\n]+/g, ' ').trim()
  const subject = (confirmation ? 'Proposta di viaggio' : 'Dettagli del viaggio') + ' · ' + name
  const message = confirmation
    ? 'Ciao!\n\nEcco la nostra proposta per “' + name + '”. Dal link puoi consultare il programma e i costi, accettare la proposta o chiederci delle modifiche.'
    : 'Ciao!\n\nEcco il programma di “' + name + '”. Nel link trovi l’itinerario e i servizi inclusi. Non occorre confermare.'
  return { subject, message: message + '\n\nA presto,\n' + agency }
}

export function emailDraft(recipient: string, subject: string, text: string) {
  const address = recipient.trim()
  if (!/^[a-z0-9._+'-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i.test(address) ||
      !subject.trim() || /[\r\n]/.test(subject)) return ''
  return 'mailto:' + address.replace(/\+/g, '%2B') + '?subject=' + encodeURIComponent(subject.trim()) +
    '&body=' + encodeURIComponent(text.replace(/\r?\n/g, '\r\n'))
}
