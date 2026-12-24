import { ArrowLeft, Banknote, ChevronRight, Users } from "lucide-react"
import { notFound } from "next/navigation"
import Link from "@/components/app-nav"
import { Badge } from "@/components/ui/badge"
import { buttonVariants } from "@/components/ui/button"
import { getLocale, getT } from "@/i18n/server"
import { getAccount, listAccounts, type Money } from "@/lib/data/accounts"
import type { PartyTable } from "@/lib/data/parties"
import { receiptNumber } from "@/lib/data/receipts"
import type { AmountCurrency } from "@/lib/data/types"
import { formatDate, today } from "@/lib/dates"
import { isEnabled } from "@/lib/features"
import { iqdToUsd } from "@/lib/money"
import { getRate } from "@/lib/rate"
import { cn } from "@/lib/utils"
import { AccountActions } from "./account-actions"
import { AccountList } from "./account-list"
import { MoneyLines, OneAmount, OWED } from "./account-money"
import { Amount } from "./amount"
import { PageHeader } from "./page-header"
import { TwoPane } from "./two-pane"

/** Customer Accounts / Supplier Accounts: who owes what on the start side, the one picked on the other. */
export async function AccountsLayout({ table, children }: { table: PartyTable; children: React.ReactNode }) {
  const [t, accounts, live] = await Promise.all([getT(), listAccounts(table), getRate()])
  // Only to put the biggest debt first: dinars are never shown converted
  const size = (m: Money) => m.usd + (live?.rate ? iqdToUsd(m.iqd, live.rate) : m.iqd / 1500)
  const rows = accounts.map(({ id, name, phone, debt }) => ({ id, name, phone, debt })).sort((a, b) => size(b.debt) - size(a.debt) || a.name.localeCompare(b.name))
  return (
    <div className="flex h-full flex-col">
      <PageHeader inset={false} title={t(`${table}.account`)} />
      <TwoPane list={<AccountList table={table} rows={rows} />}>{children}</TwoPane>
    </div>
  )
}

/** Before anyone is picked */
export async function AccountEmpty({ table }: { table: PartyTable }) {
  const t = await getT()
  return (
    <div className="flex h-full flex-col items-center justify-center gap-2 p-8 text-sm text-muted-foreground">
      <Users className="size-8 opacity-40" />
      {t(`${table}.pick`)}
    </div>
  )
}

const GOOD = "text-emerald-700 dark:text-emerald-400"
/** A payment, taken off the total above it */
const PaidAmount = ({ amount, currency }: { amount: number; currency: AmountCurrency }) => <OneAmount amount={-amount} currency={currency} className={cn("shrink-0 font-medium", GOOD)} />

/** One account: what's owed, and their invoices (unpaid first), each with the payments made on it. */
export async function AccountDetail({ table, id }: { table: PartyTable; id: string }) {
  const [t, locale, account] = await Promise.all([getT(), getLocale(), getAccount(table, id)])
  if (!account) notFound()
  const owes = account.debt.usd > 0 || account.debt.iqd > 0
  const receipts = isEnabled("receipts")
  const now = today()
  return (
    <div className="mx-auto grid max-w-4xl gap-6 p-4 md:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-2">
          <Link href={`/${table}/account`} className={cn(buttonVariants({ variant: "ghost", size: "icon" }), "md:hidden")} aria-label={t("common.close")}>
            <ArrowLeft className="rtl:rotate-180" />
          </Link>
          <div className="min-w-0">
            <h2 className="text-xl font-semibold">{account.name}</h2>
            <div className="text-sm text-muted-foreground">
              {account.phone && <bdi dir="ltr">{account.phone}</bdi>}
              {account.phone && account.address && " · "}
              {account.address}
            </div>
          </div>
        </div>
        <AccountActions table={table} party={{ id: account.id, name: account.name, phone: account.phone, address: account.address, notes: account.notes }} />
      </div>

      <div className="grid grid-cols-3 divide-x rounded-xl border bg-card rtl:divide-x-reverse">
        {([
          ["common.total", account.total, ""],
          ["common.paid", account.paid, ""],
          ["nav.debts", account.debt, owes ? OWED : "text-muted-foreground"],
        ] as const).map(([label, money, tone]) => (
          <div key={label} className="min-w-0 p-3 md:p-4">
            <div className="text-xs text-muted-foreground">{t(label)}</div>
            <MoneyLines money={money} className={cn("mt-1 text-sm font-semibold sm:text-lg md:text-xl", tone)} />
          </div>
        ))}
      </div>

      <section className="grid gap-2">
        <h3 className="font-medium">{t(table === "customers" ? "accountPage.invoices" : "accountPage.purchases")}</h3>
        {account.entries.length === 0 && <p className="rounded-xl border py-8 text-center text-sm text-muted-foreground">{t("common.noData")}</p>}
        {account.entries.map((e) => (
          // Reads like a sum: the total, less its payments, is what's left. Closed to one line until clicked
          <details key={e.id} className="group overflow-hidden rounded-xl border bg-card text-sm">
            <summary className="flex cursor-pointer list-none items-center gap-2 px-3 py-3 transition-colors hover:bg-muted/50 [&::-webkit-details-marker]:hidden">
              <ChevronRight className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-90 rtl:rotate-180 rtl:group-open:rotate-90" />
              <span className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-1">
                {e.href ? (
                  <Link href={e.href} className="font-semibold underline-offset-4 hover:underline">
                    {e.label}
                  </Link>
                ) : (
                  <span className="min-w-0 truncate font-semibold">{e.label || t("accountPage.debt")}</span>
                )}
                <span className="text-muted-foreground">{formatDate(e.date, locale)}</span>
                {e.left === 0 && <Badge variant="secondary">{t("common.paid")}</Badge>}
                {e.left > 0 && e.due_date && e.due_date < now && (
                  <Badge variant="outline" className={OWED}>
                    {t("invoices.overdue")}
                  </Badge>
                )}
              </span>
              {/* Closed: the initial amount, then what's left of it. Open: the initial amount, which the lines below take from */}
              {e.left > 0 && (
                <span className="flex shrink-0 flex-col-reverse items-end gap-x-6 group-open:hidden sm:flex-row sm:items-center">
                  <OneAmount amount={e.total} currency={e.currency} className="text-xs sm:text-sm" />
                  <span className="flex items-baseline gap-2">
                    <span className="text-xs text-muted-foreground">{t("common.remaining")}</span>
                    <OneAmount amount={e.left} currency={e.currency} className={cn("text-end font-semibold sm:min-w-20", OWED)} />
                  </span>
                </span>
              )}
              <OneAmount amount={e.total} currency={e.currency} className={cn("shrink-0 font-semibold", e.left > 0 && "hidden group-open:inline")} />
            </summary>
            <div className="border-t">
              {e.payments.map(({ receipt, amount }) => (
                <Link key={receipt.id} href={`/receipts/${receipt.id}`} className="flex items-center justify-between gap-3 py-2 ps-9 pe-3 transition-colors hover:bg-muted/50">
                  <span className="min-w-0 truncate">
                    {receiptNumber(receipt.kind, receipt.number)}
                    <span className="ms-3 text-muted-foreground">{formatDate(receipt.date, locale)}</span>
                  </span>
                  <PaidAmount amount={amount} currency={e.currency} />
                </Link>
              ))}
              {e.other > 0 && (
                <div className="flex items-center justify-between gap-3 py-2 ps-9 pe-3">
                  <span>{t("common.paid")}</span>
                  <PaidAmount amount={e.other} currency={e.currency} />
                </div>
              )}
              {e.payments.length === 0 && e.other === 0 && <p className="py-2 ps-9 pe-3 text-muted-foreground">{t("invoices.noPayments")}</p>}
              {e.left > 0 && (
                <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-t bg-muted/30 py-2.5 ps-9 pe-3">
                  <span className="font-medium">{t("common.remaining")}</span>
                  <span className="ms-auto flex items-center gap-4">
                    {receipts && e.payHref && (
                      <Link href={e.payHref} className={buttonVariants({ variant: "outline", size: "sm" })}>
                        <Banknote /> {t("invoices.recordPayment")}
                      </Link>
                    )}
                    <OneAmount amount={e.left} currency={e.currency} className={cn("font-semibold", OWED)} />
                  </span>
                </div>
              )}
            </div>
          </details>
        ))}
      </section>

      {/* Payments that weren't for one of the above */}
      {receipts && account.onAccount.length > 0 && (
        <section className="grid gap-2">
          <h3 className="font-medium">{t("accountPage.onAccount")}</h3>
          <div className="divide-y overflow-hidden rounded-xl border bg-card text-sm">
            {account.onAccount.map((r) => (
              <Link key={r.id} href={`/receipts/${r.id}`} className="flex items-center justify-between gap-3 py-2 ps-9 pe-3 transition-colors hover:bg-muted/50">
                <span className="min-w-0 truncate">
                  {receiptNumber(r.kind, r.number)}
                  <span className="ms-3 text-muted-foreground">{formatDate(r.date, locale)}</span>
                </span>
                <Amount usd={r.amount_usd} rate={r.rate_per_100} currency={r.currency} className={cn("shrink-0 font-medium", GOOD)} />
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
