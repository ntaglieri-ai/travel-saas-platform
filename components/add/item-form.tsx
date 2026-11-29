'use client'

import { Check } from 'lucide-react'
import { useId } from 'react'
import { ChoiceChips } from '@/components/choice-chips'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { FORM_SECTIONS, type FieldDef } from '@/lib/forms'
import type { ItemKind } from '@/lib/trip-data'
import { cn } from '@/lib/utils'

type ItemFormProps = {
  kind: ItemKind
  initial: Record<string, string>
  isEditing: boolean
  onSubmit: (values: Record<string, string>) => void
  onCancel?: () => void
  autofilled?: string[]
}

export function ItemForm({ kind, initial, isEditing, onSubmit, onCancel, autofilled }: ItemFormProps) {
  const formId = useId()
  const sections = FORM_SECTIONS[kind]
  const filled = new Set(autofilled)

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const values: Record<string, string> = {}
    for (const section of sections) {
      for (const field of section.fields) values[field.name] = String(data.get(field.name) ?? '').trim()
    }
    onSubmit(values)
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-6">
      {(sections || []).map((section, index) => (
        <fieldset key={section.title ?? index} className="flex flex-col gap-4 rounded-2xl border bg-card p-5">
          {section.title && (
            <legend className="float-left mb-1 w-full text-xs font-medium tracking-[0.18em] text-muted-foreground uppercase">
              {section.title}
            </legend>
          )}
          <div className="grid grid-cols-2 gap-x-3 gap-y-4">
            {(section?.fields || []).map((field) => (
              <Field
                key={field.name}
                field={field}
                id={`${formId}-${field.name}`}
                value={initial[field.name]}
                highlighted={filled.has(field.name)}
              />
            ))}
          </div>
        </fieldset>
      ))}

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        {onCancel && (
          <Button type="button" variant="outline" size="lg" className="h-12 rounded-full" onClick={onCancel}>
            Annulla modifica
          </Button>
        )}
        <Button type="submit" size="lg" className="h-12 rounded-full text-base">
          <Check aria-hidden="true" />
          {isEditing ? 'Salva modifiche' : 'Salva nel viaggio'}
        </Button>
      </div>
    </form>
  )
}

function Field({ field, id, value, highlighted }: { field: FieldDef; id: string; value?: string; highlighted?: boolean }) {
  const highlight = highlighted && 'border-accent bg-accent/5'
  if (field.type === 'choice') {
    return (
      <div className="col-span-2">
        <ChoiceChips
          name={field.name}
          legend={field.label}
          options={field.options}
          defaultValue={value || field.options[0].value}
        />
      </div>
    )
  }

  const span = field.half ? 'col-span-1' : 'col-span-2'
  return (
    <div className={cn('flex min-w-0 flex-col gap-2', span)}>
      <Label htmlFor={id}>
        {field.label}
        {field.required && (
          <span className="text-accent" aria-hidden="true">
            {' *'}
          </span>
        )}
      </Label>
      {field.type === 'textarea' ? (
        <Textarea
          id={id}
          name={field.name}
          defaultValue={value}
          placeholder={field.placeholder}
          rows={3}
          className={cn('text-base md:text-sm', highlight)}
        />
      ) : (
        <Input
          id={id}
          name={field.name}
          type={field.type}
          required={field.required}
          defaultValue={value}
          placeholder={field.placeholder}
          autoCapitalize={field.mono ? 'characters' : undefined}
          className={cn('h-11 min-w-0 text-base md:text-sm', field.mono && 'font-mono', highlight)}
        />
      )}
    </div>
  )
}
