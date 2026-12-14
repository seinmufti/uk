"use client"

import { Check, Pipette } from "lucide-react"
import { useState } from "react"
import { toast } from "sonner"
import type { Locale } from "@/i18n/locales"
import { useI18n } from "@/i18n/provider"
import { setSheetColor } from "@/lib/actions/sheet-color"
import { SHEET_COLORS, sheetColorStyle } from "@/lib/sheet-color"
import { cn } from "@/lib/utils"
import type { SheetVariant } from "./invoice-sheet"
import { PrintDialog } from "./print-dialog"
import { WhatsAppButton } from "./whatsapp-button"

// The default blue (the sheet's own colour when none is chosen)
const DEFAULT = "#1e40af"

/**
 * An invoice's (or purchase's) Print and WhatsApp buttons. It prints as what it is (a payment invoice or a
 * quotation); the sheets come rendered from the server, one per language. The colour it prints in is chosen
 * in the Print window (Default, a ready colour, or any colour) and saved with it, so WhatsApp sends the same.
 */
export function InvoiceExport({
  sheets,
  variant = "payment",
  phone,
  name,
  docId,
  kind = "sale",
  color: saved = null,
}: {
  sheets: Record<Locale, React.ReactNode>
  variant?: SheetVariant
  phone: string | null
  name: string
  docId: string
  kind?: "sale" | "purchase"
  color?: string | null
}) {
  const { t, locale } = useI18n()
  const [color, setColor] = useState<string | null>(saved)
  const style = sheetColorStyle(color)
  const choose = (next: string | null) => {
    const before = color
    setColor(next)
    setSheetColor(kind, docId, next).then((r) => {
      if (!r.ok) {
        setColor(before)
        toast.error(r.error)
      }
    })
  }
  const swatch = "relative grid size-6 shrink-0 place-items-center rounded-full border border-black/10 shadow-xs"

  const tools = (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="text-sm text-muted-foreground">{t("printPage.color")}</span>
      {/* Default: always there, to go back to the usual blue */}
      <button
        type="button"
        onClick={() => choose(null)}
        aria-pressed={color === null}
        className={cn("flex h-7 items-center gap-1.5 rounded-full border px-2 text-xs font-medium", color === null ? "border-primary bg-primary/10" : "hover:bg-muted")}
      >
        <span className="size-3.5 rounded-full" style={{ background: DEFAULT }} />
        {t("printPage.colorDefault")}
      </button>
      {SHEET_COLORS.map((c) => (
        <button key={c} type="button" onClick={() => choose(c)} aria-pressed={color === c} aria-label={c} title={c} className={swatch} style={{ background: c }}>
          {color === c && <Check className="size-3.5 text-white" />}
        </button>
      ))}
      {/* Any colour */}
      <label title={t("printPage.colorPick")} className={cn(swatch, "cursor-pointer bg-[conic-gradient(red,yellow,lime,cyan,blue,magenta,red)]")}>
        {color && !(SHEET_COLORS as readonly string[]).includes(color) ? <span className="size-4 rounded-full border-2 border-white" style={{ background: color }} /> : <Pipette className="size-3.5 text-white drop-shadow" />}
        <input type="color" value={color ?? DEFAULT} onChange={(e) => setColor(e.target.value)} onBlur={(e) => e.target.value !== saved && choose(e.target.value)} className="absolute inset-0 cursor-pointer opacity-0" aria-label={t("printPage.colorPick")} />
      </label>
    </div>
  )

  return (
    <>
      <PrintDialog sheets={sheets} style={style} tools={tools} />
      <WhatsAppButton sheet={sheets[locale]} style={style} phone={phone} name={variant === "quotation" ? name.replace("invoice", "quotation") : name} />
    </>
  )
}
