import { ChevronLeft, ChevronRight } from "lucide-react"
import Link from "next/link"
import { LinkTabs } from "@/components/link-tabs"
import { PageHeader } from "@/components/page-header"
import { ZakatPercent } from "@/components/zakat-percent"
import { buttonVariants } from "@/components/ui/button"
import { getLocale, getT } from "@/i18n/server"
import type { Locale } from "@/i18n/locales"
import { formatDate, isPeriod, PERIODS, periodLabel, periodRange, shiftPeriod, today, type Period } from "@/lib/dates"
import { getReport } from "@/lib/data/reports"
import { listExpenseCategories } from "@/lib/data/categories"
import { iqd, usd } from "@/lib/money"
import { cn } from "@/lib/utils"

/** A label and a USD amount on one line */
function Row({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex justify-between gap-4 text-sm">
      <span className="text-muted-foreground">{label}</span>
      <bdi dir="ltr" className="tabular-nums">
        {usd(value)}
      </bdi>
    </div>
  )
}

type Entry = { date: string; label: string; amount: number; href: string | null }
type SubRow = { key: string; amount: number; count: number; items: Entry[] }
type SideRow = SubRow & { subs: SubRow[] }

const money = (n: number) => (
  <bdi dir="ltr" className="tabular-nums">
    {usd(n)}
  </bdi>
)

/** The entries of a line, newest first; each opens where it was recorded */
function Entries({ items, locale }: { items: Entry[]; locale: Locale }) {
  return (
    <div className="mb-2 grid gap-0.5">
      {[...items].reverse().map((e, i) => {
        const line = (
          <>
            <span className="w-24 shrink-0 text-muted-foreground tabular-nums">{formatDate(e.date, locale)}</span>
            <span className="min-w-0 flex-1 truncate">{e.label}</span>
            {money(e.amount)}
          </>
        )
        return e.href ? (
          <Link key={i} href={e.href} className="flex items-center gap-3 rounded px-1.5 py-1 text-xs hover:bg-muted">
            {line}
          </Link>
        ) : (
          <div key={i} className="flex items-center gap-3 px-1.5 py-1 text-xs">
            {line}
          </div>
        )
      })}
    </div>
  )
}

/** A line that opens: its name, how many, and its total */
function Line({ name, count, amount, strong, children }: { name: string; count: number; amount: number; strong?: boolean; children: React.ReactNode }) {
  return (
    // Each level has its own group, so an arrow turns only with its own line
    <details className={strong ? "group/top" : "group/sub"}>
      <summary className={cn("flex cursor-pointer list-none items-center justify-between gap-4 py-2 text-sm [&::-webkit-details-marker]:hidden", strong && "font-medium")}>
        <span className="flex min-w-0 items-center gap-1.5">
          <ChevronRight className={cn("size-3.5 shrink-0 text-muted-foreground transition-transform rtl:rotate-180", strong ? "group-open/top:rotate-90 rtl:group-open/top:rotate-90" : "group-open/sub:rotate-90 rtl:group-open/sub:rotate-90")} />
          <span className="truncate">{name}</span> <span className="text-xs font-normal text-muted-foreground">({count})</span>
        </span>
        {money(amount)}
      </summary>
      <div className="ps-5">{children}</div>
    </details>
  )
}

/** One side (in or out): each line with its total, opening to its kinds (when it has them), then to the entries */
function Side({ title, rows, total, tone, t, locale, categoryNames }: { title: string; rows: SideRow[]; total: number; tone: "good" | "bad"; t: Awaited<ReturnType<typeof getT>>; locale: Locale; categoryNames: Record<string, string | null> }) {
  // A sub-line's name: an expense category, what a purchase was for, or a customer / supplier
  const subName = (key: string) =>
    key.startsWith("exp_")
      ? categoryNames[key.slice(4)] || t.dynamic(`expenses.categories.${key.slice(4)}`, key.slice(4))
      : key.startsWith("pur_")
        ? key === "pur_expense"
          ? t("expenses.title")
          : t.dynamic(`inventory.kind.${key.slice(4)}`, key.slice(4))
        : key
  const color = tone === "good" ? "text-emerald-700 dark:text-emerald-400" : "text-red-700 dark:text-red-400"
  return (
    <section className="rounded-lg border p-4">
      <h2 className={cn("mb-2 font-medium", color)}>{title}</h2>
      {rows.length === 0 && <p className="py-2 text-sm text-muted-foreground">{t("common.noData")}</p>}
      <div className="divide-y">
        {rows.map((r) => (
          r.subs.length > 0 ? (
            // Its kinds always show; each opens to its entries
            <div key={r.key} className="py-1">
              <div className="flex items-center justify-between gap-4 py-1.5 text-sm font-medium">
                <span>
                  {t.dynamic(`reports.group.${r.key}`, r.key)} <span className="text-xs font-normal text-muted-foreground">({r.count})</span>
                </span>
                {money(r.amount)}
              </div>
              <div className="divide-y divide-dashed ps-4">
                {r.subs.map((s) => (
                  <Line key={s.key} name={subName(s.key)} count={s.count} amount={s.amount}>
                    <Entries items={s.items} locale={locale} />
                  </Line>
                ))}
              </div>
            </div>
          ) : (
            <Line key={r.key} name={t.dynamic(`reports.group.${r.key}`, r.key)} count={r.count} amount={r.amount} strong>
              <Entries items={r.items} locale={locale} />
            </Line>
          )
        ))}
      </div>
      <div className={cn("mt-1 flex justify-between gap-4 border-t pt-2 font-semibold", color)}>
        <span>{t("common.total")}</span>
        {money(total)}
      </div>
    </section>
  )
}

export default async function ReportsPage({ searchParams }: PageProps<"/reports">) {
  const params = await searchParams
  const [t, locale] = await Promise.all([getT(), getLocale()])
  const period: Period = isPeriod(params.period) ? params.period : "monthly"
  const anchor = typeof params.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(params.date) ? params.date : today()
  const { from, to } = periodRange(period, anchor)
  const [report, categories] = await Promise.all([getReport(period, from, to), listExpenseCategories()])
  const categoryNames = Object.fromEntries(categories.map((c) => [c.key, c.name]))
  const href = (p: Period, d: string) => `/reports?period=${p}&date=${d}`
  const b = report.balance

  return (
    <div className="grid gap-4 p-4 md:p-6">
      <PageHeader
        title={t("reports.title")}
        tabs={
          <>
            <LinkTabs active={period} tabs={PERIODS.map((p) => ({ value: p, href: href(p, anchor), label: t(`reports.period.${p}`) }))} />
            <div className="flex items-center gap-1">
              <Link href={href(period, shiftPeriod(period, anchor, -1))} className={buttonVariants({ variant: "outline", size: "icon" })} aria-label={t("reports.prev")}>
                <ChevronLeft className="rtl:rotate-180" />
              </Link>
              <span className="min-w-40 px-2 text-center text-sm font-medium">{periodLabel(period, anchor)}</span>
              <Link href={href(period, shiftPeriod(period, anchor, 1))} className={buttonVariants({ variant: "outline", size: "icon" })} aria-label={t("reports.next")}>
                <ChevronRight className="rtl:rotate-180" />
              </Link>
            </div>
          </>
        }
      />

      {/* Two sides: money in and money out in this period (the Wallet's movements), in USD at each entry's own rate */}
      <div className="grid items-start gap-4 md:grid-cols-2">
        <Side title={t("reports.in")} rows={report.moneyIn} total={report.cashFlow.in} tone="good" t={t} locale={locale} categoryNames={categoryNames} />
        <Side title={t("reports.out")} rows={report.moneyOut} total={report.cashFlow.out} tone="bad" t={t} locale={locale} categoryNames={categoryNames} />
      </div>

      <section className="grid gap-1 rounded-lg border p-4">
        <Row label={t("reports.opening")} value={report.opening} />
        <Row label={t("reports.in")} value={report.cashFlow.in} />
        <Row label={t("reports.out")} value={0 - report.cashFlow.out || 0} />
        <div className="mt-1 flex items-baseline justify-between gap-4 border-t pt-2 font-semibold">
          <span>{t("reports.closing")}</span>
          <bdi dir="ltr" className="text-lg tabular-nums">
            {usd(b.cash)}
          </bdi>
        </div>
        {/* What the Wallet holds then, in each currency */}
        <div className="flex justify-between gap-4 text-xs text-muted-foreground tabular-nums">
          <span>{t("reports.walletHeld")}</span>
          <bdi dir="ltr">
            {usd(b.held.usd)} · {iqd(b.held.iqd)}
          </bdi>
        </div>
      </section>

      {period === "yearly" && (
        <section className="rounded-lg border border-emerald-200 bg-emerald-50/50 p-4 dark:border-emerald-900">
          <div className="mb-2 flex items-center justify-between gap-2">
            <h2 className="font-medium">{t("reports.zakat")}</h2>
            <ZakatPercent value={report.zakat.percent} />
          </div>
          <Row label={t("reports.zakatBase")} value={report.zakat.base} />
          <div className="mt-2 flex items-baseline justify-between border-t pt-3">
            <span className="font-medium">{t("reports.zakatDue", { percent: report.zakat.percent })}</span>
            <span className="block text-xl font-semibold text-emerald-800 tabular-nums dark:text-emerald-400">{usd(report.zakat.due)}</span>
          </div>
        </section>
      )}
    </div>
  )
}
