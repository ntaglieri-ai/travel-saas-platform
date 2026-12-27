'use client'

import {
  Bell,
  Check,
  Compass,
  Loader2,
  Luggage,
  Phone,
  Plane,
  Plus,
  RotateCcw,
  Settings2,
  TriangleAlert,
} from 'lucide-react'
import { matis, isMatis } from '@/lib/matis'
import { profileFields, portalFields } from '@/lib/desk'
import { useRouter } from 'next/navigation'
import { useEffect, useId, useState, useTransition } from 'react'
import { toast } from 'sonner'
import { useSetAgency } from '@/components/agency-provider'
import { BrandLogo } from '@/components/brand-logo'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { LUXURY_DEFAULT_COLORS, normalizeHex, type Agency } from '@/lib/agency'
import { contrastRatio, scopedBrandCssVars } from '@/lib/brand-colors'
import { cn } from '@/lib/utils'
import { saveAgency, type AgencyField, type AgencyInput } from './actions'

const ALABASTER = '#F8FAFC'

const toInput = (agency: Agency): AgencyInput => ({
  ...(Object.fromEntries(Object.keys(profileFields).map((k) => [k, agency.profile?.[k] || ''])) as Record<
    keyof typeof profileFields,
    string
  >),
  ...(Object.fromEntries(Object.keys(portalFields).map((k) => [k, agency.portals?.[k] || ''])) as Record<
    keyof typeof portalFields,
    string
  >),
  name: agency.name,
  logoUrl: agency.logoUrl ?? '',
  primaryColor: agency.primaryColor,
  accentColor: agency.accentColor,
  emergencyPhone: agency.emergencyPhone ?? '',
})

/** Normalized form of the draft, for dirty-checking against what is saved. */
const fingerprint = (input: AgencyInput) =>
  JSON.stringify([
    ...Object.values(input),
    input.name.trim(),
    input.logoUrl.trim(),
    normalizeHex(input.primaryColor) ?? input.primaryColor,
    normalizeHex(input.accentColor) ?? input.accentColor,
    input.emergencyPhone.trim(),
  ])

export function BrandingForm({ initialAgency }: { initialAgency: Agency }) {
  const router = useRouter()
  const setAgency = useSetAgency()
  const [saved, setSaved] = useState<AgencyInput>(() => toInput(initialAgency))
  const [draft, setDraft] = useState<AgencyInput>(() => toInput(initialAgency))
  const [errors, setErrors] = useState<Partial<Record<AgencyField, string>>>({})
  const [justSaved, setJustSaved] = useState(false)
  const [saving, startSaving] = useTransition()

  useEffect(() => {
    if (!justSaved) return
    const timer = setTimeout(() => setJustSaved(false), 2800)
    return () => clearTimeout(timer)
  }, [justSaved])

  // While a hex is half-typed, the swatch and the preview keep the last valid color.
  const [lastValid, setLastValid] = useState({
    primaryColor: initialAgency.primaryColor,
    accentColor: initialAgency.accentColor,
  })
  const primaryColor = normalizeHex(draft.primaryColor) ?? lastValid.primaryColor
  const accentColor = normalizeHex(draft.accentColor) ?? lastValid.accentColor

  const dirty = fingerprint(draft) !== fingerprint(saved)
  const isLuxury =
    primaryColor === LUXURY_DEFAULT_COLORS.primary && accentColor === LUXURY_DEFAULT_COLORS.accent

  const update = (field: AgencyField, value: string) => {
    setDraft((prev) => ({ ...prev, [field]: value }))
    const hex = normalizeHex(value)
    if (hex && (field === 'primaryColor' || field === 'accentColor'))
      setLastValid((prev) => ({ ...prev, [field]: hex }))
    setJustSaved(false)
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }))
  }

  const restoreLuxury = () => {
    setDraft((prev) => ({
      ...prev,
      primaryColor: LUXURY_DEFAULT_COLORS.primary,
      accentColor: LUXURY_DEFAULT_COLORS.accent,
    }))
    setErrors((prev) => ({ ...prev, primaryColor: undefined, accentColor: undefined }))
    setJustSaved(false)
    toast('Palette Luxury ripristinata', {
      description: 'Navy #0F172A e rame #D97706. Premi “Salva configurazione” per applicarla.',
    })
  }

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    if (saving || !dirty) return
    startSaving(async () => {
      const result = await saveAgency(draft, initialAgency.id)
      if (!result.ok) {
        setErrors(result.fieldErrors ?? {})
        toast.error('Configurazione non salvata', { description: result.error })
        return
      }
      const next = toInput(result.agency)
      setErrors({})
      setSaved(next)
      setDraft(next)
      setAgency(result.agency)
      setJustSaved(true)
      router.refresh()
      toast.success('Configurazione salvata', {
        description: `L’app ora usa il brand di ${result.agency.name}.`,
      })
    })
  }

  function extraFields(keys: (keyof typeof portalFields | keyof typeof profileFields)[]) {
    return keys.map((k) => (
      <TextField
        key={k}
        label={{ ...profileFields, ...portalFields }[k]}
        value={draft[k]}
        error={errors[k]}
        onChange={(v) => update(k, v)}
      />
    ))
  }
  const previewName = draft.name.trim() || 'Nome agenzia'

  return (
    <div>
      <div className="rise-in flex flex-col gap-3">
        <p className="text-xs font-medium tracking-[0.24em] text-accent uppercase">Identità visiva</p>
        {isMatis(draft.name) && (
          <button
            type="button"
            className="action-link self-start"
            onClick={() => {
              setDraft((previous) => ({ ...previous, ...matis }))
              setLastValid(matis)
              setJustSaved(false)
            }}
          >
            Applica colori e sito di Matis Travel
          </button>
        )}
        <h1 className="font-serif text-5xl leading-none text-balance sm:text-6xl">Impostazioni Agenzia</h1>
        <p className="max-w-xl text-sm leading-relaxed text-muted-foreground text-pretty">
          Nome, logo e colori dell’agenzia firmano ogni schermata dell’app e l’icona installata sul telefono
          dei viaggiatori. L’anteprima si aggiorna mentre scrivi; nulla cambia finché non salvi.
        </p>
      </div>

      <div className="mt-10 grid gap-8 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start">
        <aside className="lg:sticky lg:top-8 lg:order-2" aria-label="Anteprima live">
          <LivePreview
            name={previewName}
            logoUrl={draft.logoUrl.trim() || null}
            phone={draft.emergencyPhone.trim()}
            primaryColor={primaryColor}
            accentColor={accentColor}
            dirty={dirty}
          />
        </aside>

        <form id="desk-settings" onSubmit={submit} noValidate className="flex flex-col gap-6 lg:order-1">
          <FormSection
            eyebrow="01"
            title="Profilo & Brand Agenzia"
            description="Come l’agenzia si presenta nell’header e nell’app installata."
          >
            <TextField
              label="Nome agenzia"
              value={draft.name}
              onChange={(value) => update('name', value)}
              error={errors.name}
              placeholder="Es. Atelier Viaggi"
              maxLength={80}
              autoComplete="organization"
            />
            <label className="grid gap-2 font-semibold">
              Carica logo PNG o JPG
              <input
                type="file"
                accept="image/png,image/jpeg"
                className="rounded-lg border p-3"
                onChange={async (e) => {
                  const file = e.target.files?.[0]
                  if (!file) return
                  try {
                    if (file.size > 5000000 || !['image/png', 'image/jpeg'].includes(file.type)) throw Error()
                    const img = await createImageBitmap(file)
                    const canvas = document.createElement('canvas'),
                      scale = Math.min(512 / Math.max(img.width, img.height), 1)
                    canvas.width = Math.max(1, Math.round(img.width * scale))
                    canvas.height = Math.max(1, Math.round(img.height * scale))
                    canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height)
                    img.close()
                    const url = canvas.toDataURL(file.type, 0.86)
                    if (url.length > 480000) throw Error()
                    update('logoUrl', url)
                  } catch {
                    toast.error('Usa un logo PNG o JPG leggero, consigliato 512 × 512 px.')
                  }
                }}
              />
            </label>
            {draft.logoUrl.startsWith('data:') ? (
              <button type="button" className="underline" onClick={() => update('logoUrl', '')}>
                Rimuovi logo caricato
              </button>
            ) : (
              <TextField
                label="URL logo"
                value={draft.logoUrl}
                onChange={(value) => update('logoUrl', value)}
                error={errors.logoUrl}
                placeholder="https://…/logo.png"
                type="url"
                inputMode="url"
                hint="PNG o SVG con sfondo trasparente, pensato per stare su un fondo color primario. Vuoto = ancora."
              />
            )}
            {extraFields(['slogan', 'address', 'email'])}
          </FormSection>

          <FormSection
            eyebrow="02"
            title="Palette"
            description="Il primario colora header e pulsanti principali; l’accento firma dettagli, icone e indicatori."
            action={
              <Button
                type="button"
                variant="outline"
                className="h-9 rounded-full px-3.5"
                onClick={restoreLuxury}
                disabled={isLuxury}
              >
                <RotateCcw aria-hidden="true" />
                Ripristina stile Luxury Default
              </Button>
            }
          >
            <ColorField
              label="Colore primario"
              value={draft.primaryColor}
              color={primaryColor}
              onChange={(value) => update('primaryColor', value)}
              error={errors.primaryColor}
              fallback={LUXURY_DEFAULT_COLORS.primary}
            />
            <ColorField
              label="Colore accento"
              value={draft.accentColor}
              color={accentColor}
              onChange={(value) => update('accentColor', value)}
              error={errors.accentColor}
              fallback={LUXURY_DEFAULT_COLORS.accent}
              warning={
                contrastRatio(accentColor, ALABASTER) < 3
                  ? `Sullo sfondo chiaro dell’app l’accento è poco leggibile (${contrastRatio(accentColor, ALABASTER).toFixed(1)}:1). Scegli una tonalità più scura.`
                  : undefined
              }
            />
          </FormSection>

          <FormSection
            eyebrow="03"
            title="Assistenza"
            description="Il numero che i viaggiatori chiamano dalla scheda Avvisi."
          >
            <TextField
              label="Telefono emergenze"
              value={draft.emergencyPhone}
              onChange={(value) => update('emergencyPhone', value)}
              error={errors.emergencyPhone}
              placeholder="+39 333 000 0000"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
            />
          </FormSection>
          <FormSection
            eyebrow="04"
            title="Canali diretti & social"
            description="Visibili nella scheda Assistenza della Web-App."
          >
            {extraFields(['whatsapp', 'instagram', 'facebook', 'website'])}
          </FormSection>
          <span id="fornitori" />
          <FormSection
            eyebrow="05"
            title="Portali operativi"
            description="Solo per lo staff. Inserisci i link HTTPS dei fornitori, senza credenziali o token."
          >
            {extraFields(Object.keys(portalFields) as (keyof typeof portalFields)[])}
          </FormSection>
          <FormSection
            eyebrow="06"
            title="Integrazioni & automazioni"
            description="Stato dei canali disponibili"
          >
            <p>WhatsApp · Apertura conversazione con messaggio precompilato</p>
            <p>WhatsApp Cloud API e pubblicazione Meta · In programma</p>
          </FormSection>

          <div className="flex flex-col gap-3 rounded-3xl border bg-card p-5 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-muted-foreground" aria-live="polite">
              {saving
                ? 'Salvataggio in corso…'
                : justSaved
                  ? 'Configurazione salvata: l’app è già aggiornata.'
                  : dirty
                    ? 'Hai modifiche non salvate.'
                    : 'Tutto salvato.'}
            </p>
            <Button
              type="submit"
              size="lg"
              disabled={saving || (!dirty && !justSaved)}
              className={cn(
                'h-12 rounded-full px-6 text-base transition-colors',
                justSaved && 'bg-accent text-accent-foreground disabled:opacity-100',
              )}
            >
              {saving ? (
                <Loader2 className="animate-spin" aria-hidden="true" />
              ) : justSaved ? (
                <Check aria-hidden="true" />
              ) : null}
              {saving ? 'Salvataggio…' : justSaved ? 'Salvato' : 'Salva configurazione'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}

/* ---------- form building blocks ---------- */

type FormSectionProps = {
  eyebrow: string
  title: string
  description: string
  action?: React.ReactNode
  children: React.ReactNode
}

function FormSection({ eyebrow, title, description, action, children }: FormSectionProps) {
  return (
    <section className="rise-in flex flex-col gap-5 rounded-3xl border bg-card p-5 sm:p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex flex-col gap-1.5">
          <p className="font-serif text-sm text-accent italic">{eyebrow}</p>
          <h2 className="font-serif text-3xl leading-none">{title}</h2>
          <p className="max-w-md text-sm leading-relaxed text-muted-foreground text-pretty">{description}</p>
        </div>
        {action}
      </div>
      <div className="flex flex-col gap-5">{children}</div>
    </section>
  )
}

type TextFieldProps = Omit<React.ComponentProps<'input'>, 'onChange' | 'value'> & {
  label: string
  value: string
  onChange: (value: string) => void
  error?: string
  hint?: string
}

function TextField({ label, value, onChange, error, hint, className, ...props }: TextFieldProps) {
  const id = useId()
  const describedBy = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ') || undefined
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={cn('h-11 rounded-xl bg-background px-3.5', className)}
        {...props}
      />
      {hint && !error && (
        <p id={`${id}-hint`} className="text-xs leading-relaxed text-muted-foreground">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="text-xs font-medium text-destructive">
          {error}
        </p>
      )}
    </div>
  )
}

type ColorFieldProps = {
  label: string
  /** Raw text as typed. */
  value: string
  /** Last valid color, shown in the swatch. */
  color: string
  onChange: (value: string) => void
  fallback: string
  error?: string
  warning?: string
}

function ColorField({ label, value, color, onChange, fallback, error, warning }: ColorFieldProps) {
  const id = useId()
  const typedInvalid = value.trim() !== '' && !normalizeHex(value)
  const message = error ?? (typedInvalid ? 'Formato #RRGGBB, ad esempio #0F172A.' : undefined)

  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={`${id}-hex`}>{label}</Label>
      <div className="flex items-center gap-3">
        <label
          className="relative size-11 shrink-0 cursor-pointer overflow-hidden rounded-xl border shadow-[inset_0_0_0_1px_rgb(15_23_42/0.06)] transition-transform focus-within:ring-3 focus-within:ring-ring/50 hover:scale-[1.03]"
          style={{ backgroundColor: color }}
        >
          <span className="sr-only">Scegli {label.toLowerCase()} dalla tavolozza</span>
          <input
            type="color"
            value={color.toLowerCase()}
            onChange={(event) => onChange(event.target.value.toUpperCase())}
            className="absolute inset-0 size-full cursor-pointer opacity-0"
          />
        </label>
        <Input
          id={`${id}-hex`}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onBlur={() => onChange(normalizeHex(value) ?? (value.trim() ? value : fallback))}
          maxLength={7}
          spellCheck={false}
          autoCapitalize="characters"
          aria-invalid={message ? true : undefined}
          aria-describedby={message || warning ? `${id}-note` : undefined}
          className="h-11 max-w-40 rounded-xl bg-background px-3.5 font-mono tracking-wider uppercase"
        />
        <span className="hidden text-xs text-muted-foreground sm:inline">predefinito {fallback}</span>
      </div>
      {(message || warning) && (
        <p
          id={`${id}-note`}
          className={cn(
            'flex items-start gap-1.5 text-xs leading-relaxed',
            message ? 'font-medium text-destructive' : 'text-muted-foreground',
          )}
        >
          {!message && <TriangleAlert className="mt-0.5 size-3.5 shrink-0 text-accent" aria-hidden="true" />}
          {message ?? warning}
        </p>
      )}
    </div>
  )
}

/* ---------- live preview ---------- */

type LivePreviewProps = {
  name: string
  logoUrl: string | null
  phone: string
  primaryColor: string
  accentColor: string
  dirty: boolean
}

function LivePreview({ name, logoUrl, phone, primaryColor, accentColor, dirty }: LivePreviewProps) {
  return (
    <div className="flex flex-col gap-4 rounded-3xl border bg-card p-5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-medium tracking-[0.18em] text-muted-foreground uppercase">
          Anteprima live
        </p>
        <span
          className={cn(
            'flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors',
            dirty ? 'bg-accent/10 text-accent' : 'bg-secondary text-muted-foreground',
          )}
        >
          <span
            className={cn(
              'size-1.5 rounded-full',
              dirty ? 'animate-pulse bg-accent' : 'bg-muted-foreground/50',
            )}
          />
          {dirty ? 'Non salvata' : 'Come in app'}
        </span>
      </div>

      {/* Scoped tokens: everything inside renders with the draft colors. */}
      <div
        style={scopedBrandCssVars({ primaryColor, accentColor })}
        className="overflow-hidden rounded-[1.75rem] border bg-background shadow-[0_24px_48px_-28px_rgb(15_23_42/0.45)]"
      >
        <div className="flex items-center justify-between gap-3 bg-primary px-4 py-3 text-primary-foreground transition-colors duration-300">
          <p className="flex min-w-0 items-center gap-2">
            <BrandLogo logoUrl={logoUrl} name={name} className="h-6" />
            <span className="truncate font-serif text-xl leading-none tracking-tight">{name}</span>
          </p>
          <span className="flex size-8 items-center justify-center rounded-full text-primary-foreground/80">
            <Settings2 className="size-4" aria-hidden="true" />
          </span>
        </div>

        <div className="flex flex-col gap-4 px-4 pt-5 pb-4">
          <div className="flex flex-col gap-1.5">
            <p className="text-[10px] font-medium tracking-[0.24em] text-accent uppercase transition-colors">
              Il tuo viaggio
            </p>
            <p className="font-serif text-4xl leading-none">Itinerario</p>
            <p className="text-xs leading-relaxed text-muted-foreground">
              Voli, hotel e prenotazioni in ordine di orario.
            </p>
          </div>

          <div className="flex items-center gap-3 rounded-2xl border bg-card p-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-accent/10">
              <Plane className="size-4 text-accent" aria-hidden="true" />
            </span>
            <div className="min-w-0 text-xs">
              <p className="font-medium text-foreground">Volo di andata</p>
              <p className="text-muted-foreground">Partenza 08:40 · Terminal 1</p>
            </div>
            <span className="ml-auto rounded-full bg-secondary px-2 py-0.5 font-mono text-[10px] text-muted-foreground">
              ABC123
            </span>
          </div>

          <div className="flex flex-col gap-2">
            <span className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full bg-primary text-sm font-medium text-primary-foreground transition-colors duration-300">
              <Plus className="size-4" aria-hidden="true" />
              Inserisci dettagli viaggio
            </span>
            <span className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full bg-accent text-sm font-medium text-accent-foreground transition-colors duration-300">
              <Phone className="size-4" aria-hidden="true" />
              {phone ? `Chiama ${phone}` : 'Chiama l’agenzia'}
            </span>
          </div>
        </div>

        <div className="flex justify-around border-t bg-card/90 px-2 pt-1.5 pb-2 text-[10px] font-medium text-muted-foreground">
          {[
            { icon: Luggage, label: 'Viaggio', active: true },
            { icon: Plus, label: 'Aggiungi', add: true },
            { icon: Compass, label: 'Esplora' },
            { icon: Bell, label: 'Avvisi' },
          ].map(({ icon: Icon, label, active, add }) => (
            <span
              key={label}
              className={cn('relative flex flex-col items-center gap-1 pt-1', active && 'text-foreground')}
            >
              {active && (
                <span className="absolute -top-1.5 h-0.5 w-6 rounded-full bg-accent" aria-hidden="true" />
              )}
              <span
                className={cn(
                  'flex h-6 items-center justify-center',
                  add &&
                    'size-6 rounded-full bg-primary text-primary-foreground transition-colors duration-300',
                )}
              >
                <Icon className={add ? 'size-3.5' : 'size-4'} aria-hidden="true" />
              </span>
              {label}
            </span>
          ))}
        </div>
      </div>

      <dl className="grid grid-cols-2 gap-2 text-xs">
        <Swatch label="Primario" color={primaryColor} />
        <Swatch label="Accento" color={accentColor} />
      </dl>
    </div>
  )
}

function Swatch({ label, color }: { label: string; color: string }) {
  return (
    <div className="flex items-center gap-2 rounded-xl bg-secondary px-2.5 py-2">
      <span
        className="size-5 shrink-0 rounded-md border"
        style={{ backgroundColor: color }}
        aria-hidden="true"
      />
      <div className="min-w-0">
        <dt className="text-muted-foreground">{label}</dt>
        <dd className="font-mono text-foreground">{color}</dd>
      </div>
    </div>
  )
}
