import { Plus } from "lucide-react"
import Link from "@/components/app-nav"
import { Amount } from "@/components/amount"
import { DocList } from "@/components/doc-list"
import { PageHeader } from "@/components/page-header"
import { TwoPane } from "@/components/two-pane"
import { buttonVariants } from "@/components/ui/button"
import { getT } from "@/i18n/server"
import { today } from "@/lib/dates"
import { listInvoices } from "@/lib/data/invoices"
import { listPurchases } from "@/lib/data/purchases"
import type { DocKind, InvoiceRow } from "@/lib/data/types"
import { docNumber, iqd, usd, usdToIqd } from "@/lib/money"

/**
 * Sales invoices (/invoices) and purchase invoices (/purchases): the same list and header for both.
 * plural: titled in the plural (the redesign).
 */
export async function DocsLayout({ kind, plural = false, children }: { kind: DocKind; plural?: boolean; children: React.ReactNode }) {
  const t = await getT()
  const sale = kind === "sale"
  const rows: InvoiceRow[] = await (sale ? listInvoices() : listPurchases())
  const base = sale ? "/invoices" : "/purchases"
  const now = today()
  const badge = (r: InvoiceRow) =>
    r.doc_type === "quotation"
      ? ({ label: t("sheet.quotation"), tone: "muted" } as const)
      : r.status === "paid"
      ? ({ label: t("invoices.status.paid"), tone: "good" } as const)
      : r.due_date && r.due_date < now
        ? ({ label: t("invoices.overdue"), tone: "bad" } as const)
        : ({ label: t(r.amount_paid_usd > 0 ? "invoices.partlyPaid" : "invoices.status.unpaid"), tone: "warn" } as const)
  return (
    <div className="flex h-full flex-col">
      <PageHeader inset={false} title={t(`${sale ? "invoices" : "purchases"}.${plural ? "plural" : "title"}`)} />
      <TwoPane
        list={
          <>
            <DocList
              basePath={base}
              action={
                <Link href={`${base}/new`} prefetch className={buttonVariants()}>
                  <Plus /> {t(sale ? "invoices.new" : "purchases.new")}
                </Link>
              }
              empty={t(sale ? "invoices.empty" : "purchases.empty")}
              items={rows.map((r) => ({
                id: r.id,
                title: `#${docNumber(r.number)}`,
                subtitle: r.customer_name ?? t(sale ? "invoices.noCustomer" : "purchases.noSupplier"),
                date: r.date,
                // Only in the invoice's own currency
                amount: <Amount usd={r.total_usd} rate={r.rate_per_100} mode={r.currency_mode} />,
                text: r.currency_mode === "iqd" && r.rate_per_100 ? iqd(usdToIqd(r.total_usd, r.rate_per_100)) : usd(r.total_usd),
                badge: badge(r),
              }))}
            />
          </>
        }
      >
        {children}
      </TwoPane>
    </div>
  )
}
