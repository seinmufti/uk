/** Ready-made colours for a printed invoice (its company name and striped rows); null is the default blue. */
export const SHEET_COLORS = ["#b91c1c", "#c2410c", "#b45309", "#15803d", "#0f766e", "#0369a1", "#6d28d9", "#be185d", "#374151", "#111827"] as const

export const isSheetColor = (c: unknown): c is string => typeof c === "string" && /^#[0-9a-fA-F]{6}$/.test(c)

/** The CSS variables a sheet reads its colour from; none for the default (it falls back to its blue). */
export function sheetColorStyle(color: string | null | undefined): React.CSSProperties | undefined {
  if (!isSheetColor(color)) return undefined
  return { "--sheet-accent": color, "--sheet-stripe": `color-mix(in srgb, ${color} 12%, white)` } as React.CSSProperties
}
