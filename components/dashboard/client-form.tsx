import { Field, choices } from './fields'
import { RecordForm } from './record-form'
export type Client = {
  passport_expiry: string
  segment: string
  id: string
  name: string
  phone: string
  email: string
  notes: string
}
export function ClientForm({ agency, client: c }: { agency: string; client?: Client }) {
  return (
    <RecordForm kind="clients" label={c ? 'Modifica cliente' : 'Nuovo cliente'} agency={agency} id={c?.id}>
      <Field label="Nome cliente" name="name" value={c?.name} max={80} />
      <p>Inserisci almeno un recapito.</p>
      <Field label="Email" name="email" type="email" optional value={c?.email} />
      <Field label="Telefono" name="phone" optional value={c?.phone} />
      <Field
        name="segment"
        label="Tipologia cliente"
        options={choices('Individuale|Coppia|Famiglia|Gruppo|Azienda')}
        optional
        value={c?.segment}
      />
      <Field
        name="passport_expiry"
        label="Scadenza passaporto"
        type="date"
        optional
        value={c?.passport_expiry}
      />
      <Field label="Note interne" type="area" name="notes" optional value={c?.notes} />
    </RecordForm>
  )
}
