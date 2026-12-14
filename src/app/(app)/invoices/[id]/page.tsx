import { ArrowLeft, Pencil } from "lucide-react"
import Link from "next/link"
import { notFound } from "next/navigation"
import { DocPayments } from "@/components/doc-payments"
import { InvoiceActions } from "@/components/invoice-actions"
import { InvoiceDocument, InvoicePaper } from "@/components/invoice-document"
import { InvoiceExport } from "@/components/invoice-export"
import { LOCALES, type Locale } from "@/i18n/locales"
import { docNumber } from "@/lib/money"
import { buttonVariants } from "@/components/ui/button"
import { getLocale, getT } from "@/i18n/server"
import { getInvoice } from "@/lib/data/invoices"
import { receiptsFor } from "@/lib/data/receipts"
import { cn } from "@/lib/utils"

export default async function InvoicePage({ params }: PageProps<"/invoices/[id]">) {
  const { id } = await params
  const [t, locale, invoice, receipts] = await Promise.all([getT(), getLocale(), getInvoice(id), receiptsFor({ invoiceId: id })])
  if (!invoice) notFound()
  // A payment invoice or a quotation (changed on its form; a quotation has a button to make it a payment invoice)
  const variant = invoice.doc_type ?? "payment"

  return (
    <div className="mx-auto max-w-3xl p-4 md:p-6">
      <div className="mb-4 flex flex-wrap items-center gap-2 print:hidden">
        <Link href="/invoices" className={cn(buttonVariants({ variant: "ghost", size: "icon" }), "md:hidden")} aria-label={t("common.close")}>
          <ArrowLeft className="rtl:rotate-180" />
        </Link>
        <div className="ms-auto flex flex-wrap gap-2">
          <Link href={`/invoices/${id}/edit`} className={buttonVariants({ variant: "outline" })}>
            <Pencil /> {t("common.edit")}
          </Link>
          <InvoiceActions id={id} status={invoice.status} docType={variant} />
          <InvoiceExport
            variant={variant}
            docId={id}
            color={invoice.accent_color}
            sheets={Object.fromEntries(LOCALES.map((l) => [l, <InvoicePaper key={l} invoice={invoice} lang={l} variant={variant} />])) as Record<Locale, React.ReactNode>}
            phone={invoice.customer?.phone ?? null}
            name={`invoice-${docNumber(invoice.number)}`}
          />
        </div>
      </div>

      <InvoiceDocument invoice={invoice} t={t} locale={locale} />
      {/* Money received against this invoice; a new receipt opens already pointed at it */}
      <DocPayments receipts={receipts} mode={invoice.currency_mode} recordHref={invoice.status === "paid" || variant === "quotation" ? null : `/receipts/new?kind=in&invoice=${id}`} />
    </div>
  )
}
