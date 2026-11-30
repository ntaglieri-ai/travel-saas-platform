import type { CSSProperties } from 'react'
import type { Agency } from '@/lib/agency'

/** Text colors used on top of brand surfaces: the app's alabaster and navy. */
const LIGHT_TEXT = '#F8FAFC'
const DARK_TEXT = '#0F172A'

function channel(value: number) {
  const c = value / 255
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
}

/** WCAG relative luminance of a `#RRGGBB` color. */
export function luminance(hex: string) {
  const n = Number.parseInt(hex.slice(1), 16)
  return 0.2126 * channel((n >> 16) & 255) + 0.7152 * channel((n >> 8) & 255) + 0.0722 * channel(n & 255)
}

/** WCAG contrast ratio between two `#RRGGBB` colors (1–21). */
export function contrastRatio(a: string, b: string) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

/**
 * Text color for a brand surface. The editorial look prefers light text on color, so it stays
 * light while it clears 3:1 (WCAG for large text and UI, which is what sits on brand fills);
 * past that, e.g. on a pale yellow, it switches to navy. The luxury copper (#D97706) stays white.
 */
export function readableOn(background: string, light: string = LIGHT_TEXT) {
  return contrastRatio(background, light) >= 3 ? light : DARK_TEXT
}

type BrandColors = Pick<Agency, 'primaryColor' | 'accentColor'>
type CssVars = CSSProperties & Record<`--${string}`, string>

/**
 * `--brand-*` variables for `<html>`. `globals.css` maps the design tokens onto them
 * (`--primary: var(--brand-primary, #0f172a)`), so every `bg-primary` / `text-accent` follows.
 */
export function brandCssVars({ primaryColor, accentColor }: BrandColors): CssVars {
  return {
    '--brand-primary': primaryColor,
    '--brand-primary-foreground': readableOn(primaryColor),
    '--brand-accent': accentColor,
    '--brand-accent-foreground': readableOn(accentColor, '#FFFFFF'),
  }
}

/**
 * Variables for a scoped subtree such as the Live Preview. Tokens declared with `var()` on
 * `:root` are resolved there, so a child must override the tokens themselves, not only `--brand-*`.
 */
export function scopedBrandCssVars(colors: BrandColors): CssVars {
  const vars = brandCssVars(colors)
  return {
    ...vars,
    '--primary': vars['--brand-primary'],
    '--primary-foreground': vars['--brand-primary-foreground'],
    '--accent': vars['--brand-accent'],
    '--accent-foreground': vars['--brand-accent-foreground'],
    '--ring': vars['--brand-accent'],
  }
}

/** Writes the brand variables on `<html>` so a saved change shows up without a reload. */
export function applyBrandToDocument(colors: BrandColors) {
  const root = document.documentElement
  for (const [name, value] of Object.entries(brandCssVars(colors))) root.style.setProperty(name, String(value))
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', colors.primaryColor)
}
