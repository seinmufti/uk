"use client"

import { Check, Pipette } from "lucide-react"
import { useI18n } from "@/i18n/provider"
import { SHEET_COLORS } from "@/lib/sheet-color"
import { cn } from "@/lib/utils"

// The default blue (the sheet's own colour when none is chosen)
const DEFAULT = "#1e40af"

/** The colour an invoice prints in: Default (always there to go back to), ready colours, or any colour. */
export function SheetColorPicker({ value, onChange }: { value: string | null; onChange: (color: string | null) => void }) {
  const { t } = useI18n()
  const swatch = "relative grid size-6 shrink-0 place-items-center rounded-full border border-black/10 shadow-xs"
  const custom = !!value && !(SHEET_COLORS as readonly string[]).includes(value)
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="text-sm text-muted-foreground">{t("printPage.color")}</span>
      <button
        type="button"
        onClick={() => onChange(null)}
        aria-pressed={value === null}
        className={cn("flex h-7 items-center gap-1.5 rounded-full border px-2 text-xs font-medium", value === null ? "border-primary bg-primary/10" : "hover:bg-muted")}
      >
        <span className="size-3.5 rounded-full" style={{ background: DEFAULT }} />
        {t("printPage.colorDefault")}
      </button>
      {SHEET_COLORS.map((c) => (
        <button key={c} type="button" onClick={() => onChange(c)} aria-pressed={value === c} aria-label={c} title={c} className={swatch} style={{ background: c }}>
          {value === c && <Check className="size-3.5 text-white" />}
        </button>
      ))}
      <label title={t("printPage.colorPick")} className={cn(swatch, "cursor-pointer bg-[conic-gradient(red,yellow,lime,cyan,blue,magenta,red)]")}>
        {custom ? <span className="size-4 rounded-full border-2 border-white" style={{ background: value }} /> : <Pipette className="size-3.5 text-white drop-shadow" />}
        <input type="color" value={value ?? DEFAULT} onChange={(e) => onChange(e.target.value)} className="absolute inset-0 cursor-pointer opacity-0" aria-label={t("printPage.colorPick")} />
      </label>
    </div>
  )
}
