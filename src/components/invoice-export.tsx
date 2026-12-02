"use client"

import type { Locale } from "@/i18n/locales"
import { useI18n } from "@/i18n/provider"
import type { SheetVariant } from "./invoice-sheet"
import { PrintDialog } from "./print-dialog"
import { WhatsAppButton } from "./whatsapp-button"

/**
 * A customer invoice's Print and WhatsApp buttons. It prints as what it is (a payment invoice or a quotation,
 * chosen on its form); the sheets come rendered from the server, one per language.
 */
export function InvoiceExport({ sheets, variant, phone, name }: { sheets: Record<Locale, React.ReactNode>; variant: SheetVariant; phone: string | null; name: string }) {
  const { locale } = useI18n()
  return (
    <>
      <PrintDialog sheets={sheets} />
      <WhatsAppButton sheet={sheets[locale]} phone={phone} name={variant === "quotation" ? name.replace("invoice", "quotation") : name} />
    </>
  )
}
