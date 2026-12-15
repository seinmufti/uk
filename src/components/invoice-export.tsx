"use client"

import type { Locale } from "@/i18n/locales"
import { useI18n } from "@/i18n/provider"
import { sheetColorStyle } from "@/lib/sheet-color"
import type { SheetVariant } from "./invoice-sheet"
import { PrintDialog } from "./print-dialog"
import { WhatsAppButton } from "./whatsapp-button"

/**
 * An invoice's (or purchase's) Print and WhatsApp buttons. It prints as what it is (a payment invoice or a
 * quotation) in its colour, both chosen on its form; the sheets come rendered from the server, one per language.
 */
export function InvoiceExport({ sheets, variant = "payment", phone, name, color }: { sheets: Record<Locale, React.ReactNode>; variant?: SheetVariant; phone: string | null; name: string; color?: string | null }) {
  const { locale } = useI18n()
  const style = sheetColorStyle(color)
  return (
    <>
      <PrintDialog sheets={sheets} style={style} />
      <WhatsAppButton sheet={sheets[locale]} style={style} phone={phone} name={variant === "quotation" ? name.replace("invoice", "quotation") : name} />
    </>
  )
}
