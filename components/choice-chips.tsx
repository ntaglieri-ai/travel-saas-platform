import type { LucideIcon } from 'lucide-react'

type ChoiceChipsProps<T extends string> = {
  name: string
  legend: string
  options: { value: T; label: string; icon: LucideIcon }[]
  defaultValue: T
}

export function ChoiceChips<T extends string>({ name, legend, options, defaultValue }: ChoiceChipsProps<T>) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-2 text-sm font-medium">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map(({ value, label, icon: Icon }) => (
          <label key={value} className="cursor-pointer">
            <input
              type="radio"
              name={name}
              value={value}
              defaultChecked={value === defaultValue}
              className="peer sr-only"
            />
            <span className="flex items-center gap-1.5 rounded-full border bg-card px-3 py-1.5 text-sm text-muted-foreground transition-colors peer-checked:border-primary peer-checked:bg-primary peer-checked:text-primary-foreground peer-focus-visible:ring-2 peer-focus-visible:ring-ring hover:text-foreground">
              <Icon className="size-3.5" aria-hidden="true" />
              {label}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}
