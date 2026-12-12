import type { CSSProperties, ReactNode } from 'react';
import { sanitizeCustomClass } from '../../lib/salla-cart';
import { clampNumber, extractDropdownValue } from '../../lib/theme-settings';
import type { SectionStyleFields } from '../../lib/types';

export type SectionPaddingVariant = 'compact' | 'normal' | 'spacious';

export interface ResolvedSectionStyle {
  className: string;
  style?: CSSProperties;
}

function normalizeColorValue(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  // Accept standard hex, rgb/rgba, hsl/hsla, or CSS custom properties
  if (/^(#([0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})|(rgb|hsl)a?\([^)]+\)|var\(--[a-z0-9-]+\))$/i.test(trimmed)) {
    return trimmed;
  }
  return '';
}

function resolvePaddingVariant(raw: unknown): SectionPaddingVariant | undefined {
  const val = extractDropdownValue(raw).toLowerCase();
  if (val === 'compact' || val === 'normal' || val === 'spacious') {
    return val;
  }
  return undefined;
}

function resolveMobileColumns(raw: unknown): '1' | '2' | undefined {
  const val = extractDropdownValue(raw);
  if (val === '1' || val === '2') return val;
  const num = Number(raw);
  if (num === 1 || num === 2) return String(num) as '1' | '2';
  return undefined;
}

/**
 * Resolves a section's `items_limit` (with optional fallback/bounds) for repeatable blocks.
 */
export function resolveItemsLimit(
  raw: unknown,
  fallback: number,
  min: number,
  max: number,
): number {
  if (raw === undefined || raw === null || raw === '') return fallback;
  return clampNumber(raw, fallback, min, max);
}

/**
 * Computes scoped CSS custom properties and semantic modifier classes from a home
 * component's self-contained styling controls (`section_*`, `columns_*`, `hide_on_mobile`,
 * `custom_class`). Only defined values are injected so theme defaults remain untouched.
 */
export function buildSectionStyle(fields?: SectionStyleFields): ResolvedSectionStyle {
  if (!fields) {
    return { className: '' };
  }

  const vars: Record<string, string> = {};

  const bg = normalizeColorValue(fields.section_bg);
  if (bg) vars['--sec-bg'] = bg;

  const text = normalizeColorValue(fields.section_text);
  if (text) vars['--sec-text'] = text;

  const accent = normalizeColorValue(fields.section_accent);
  if (accent) vars['--sec-accent'] = accent;

  if (
    fields.section_radius !== undefined &&
    fields.section_radius !== null &&
    fields.section_radius !== ''
  ) {
    const parsedRadius = Number(fields.section_radius);
    if (Number.isFinite(parsedRadius)) {
      vars['--sec-radius'] = `${Math.max(0, Math.min(32, Math.round(parsedRadius)))}px`;
    }
  }

  if (
    fields.columns_desktop !== undefined &&
    fields.columns_desktop !== null &&
    fields.columns_desktop !== ''
  ) {
    const parsedCols = Number(fields.columns_desktop);
    if (Number.isFinite(parsedCols)) {
      vars['--sec-cols-desktop'] = String(Math.max(1, Math.min(6, Math.round(parsedCols))));
    }
  }

  const colsMobile = resolveMobileColumns(fields.columns_mobile);
  if (colsMobile) {
    vars['--sec-cols-mobile'] = colsMobile;
  }

  const paddingVariant = resolvePaddingVariant(fields.section_padding_y);
  const className = sanitizeCustomClass(
    paddingVariant && `th-section--pad-${paddingVariant}`,
    fields.section_border === true && 'th-section--bordered',
    Boolean(bg) && 'th-section--has-bg',
    fields.hide_on_mobile === true && 'th-hide-mobile',
    fields.custom_class,
    fields.className,
  );

  const style = Object.keys(vars).length > 0 ? (vars as CSSProperties) : undefined;
  return { className, style };
}

export interface SectionWrapperProps {
  fields?: SectionStyleFields;
  baseClassName?: string;
  className?: string;
  style?: CSSProperties;
  'aria-label'?: string;
  children: ReactNode;
}

/**
 * Shared wrapper for all NORA home components that scopes per-section CSS variables
 * (`--sec-*`) and semantic modifier classes directly on the `<section>` element.
 */
export function SectionWrapper({
  fields,
  baseClassName,
  className,
  style,
  'aria-label': ariaLabel,
  children,
}: SectionWrapperProps) {
  const resolved = buildSectionStyle(fields);
  const mergedClassName = sanitizeCustomClass(baseClassName, resolved.className, className);
  const mergedStyle =
    resolved.style || style ? ({ ...resolved.style, ...style } as CSSProperties) : undefined;

  return (
    <section className={mergedClassName} style={mergedStyle} aria-label={ariaLabel}>
      {children}
    </section>
  );
}
