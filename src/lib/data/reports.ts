import "server-only"
import { db, must } from "@/lib/db"
import { parseISODate, toISODate, type Period } from "@/lib/dates"
import { num, round2 } from "@/lib/money"
import { getWallet } from "./wallet"

export type Bucket = { label: string; income: number; expenses: number }

/** Splits [from, to] into chart buckets: days for a week or month, months for a quarter or year. */
function buckets(period: Period, from: string, to: string) {
  const out: { label: string; from: string; to: string }[] = []
  if (period === "daily") return [{ label: from, from, to }]
  const start = parseISODate(from)
  const end = parseISODate(to)
  if (period === "weekly" || period === "monthly") {
    for (const d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
      const iso = toISODate(d)
      out.push({ label: period === "weekly" ? `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}` : String(d.getDate()), from: iso, to: iso })
    }
  } else {
    for (const d = new Date(start); d <= end; d.setMonth(d.getMonth() + 1, 1)) {
      const last = new Date(d.getFullYear(), d.getMonth() + 1, 0)
      out.push({ label: String(d.getMonth() + 1).padStart(2, "0"), from: toISODate(d), to: toISODate(last) })
    }
  }
  return out
}

/**
 * Everything the reports page shows for one period, plus the balance sheet as of the period's end. All in USD,
 * each entry at the rate it was entered with (so nothing is converted at today's rate).
 *  Net profit = income (payment invoices) − expenses − purchases for stock − purchases for expenses.
 *  Purchases for assets are not a cost: they are an asset (Fixed assets).
 *  Cash = the Wallet's movements up to the end of the period.
 */
export async function getReport(period: Period, from: string, to: string) {
  const [invoices, expenses, purchaseRows, inventory, debts, settings, wallet] = await Promise.all([
    // Quotations aren't sales
    db().from("invoices").select("date, amount_paid_usd, discount_usd, invoice_items(total_usd)").eq("doc_type", "payment").lte("date", to),
    db().from("expenses").select("date, amount_usd").lte("date", to),
    db().from("purchases").select("date, purpose, discount_usd, purchase_items(qty, unit_cost_usd)").lte("date", to),
    db().from("inventory_items").select("kind, value_usd, date").lte("date", to),
    db().from("debts").select("direction, amount_usd, paid_usd, date").lte("date", to),
    db().from("settings").select("zakat_percent").eq("id", 1).single(),
    getWallet(),
  ])
  const inRange = (d: string) => d >= from && d <= to
  const sum = <T,>(rows: T[], pick: (r: T) => number) => round2(rows.reduce((s, r) => s + pick(r), 0))

  const inv = must(invoices).map((i) => {
    const total = Math.max(0, i.invoice_items.reduce((s: number, x: { total_usd: string }) => s + num(x.total_usd), 0) - num(i.discount_usd))
    const received = Math.min(total, num(i.amount_paid_usd))
    return { date: i.date as string, total, received, due: Math.max(0, total - received) }
  })
  const exp = must(expenses).map((e) => ({ date: e.date as string, amount: num(e.amount_usd) }))
  const pur = must(purchaseRows).map((p) => ({
    date: p.date as string,
    purpose: (p.purpose ?? "stock") as "stock" | "asset" | "expense",
    total: Math.max(0, p.purchase_items.reduce((s: number, x: { qty: string; unit_cost_usd: string }) => s + num(x.qty) * num(x.unit_cost_usd), 0) - num(p.discount_usd)),
  }))
  // What counts against profit on a day: expenses, and purchases for stock or expenses
  const costOf = (d: (date: string) => boolean) => sum(exp.filter((e) => d(e.date)), (e) => e.amount) + sum(pur.filter((p) => p.purpose !== "asset" && d(p.date)), (p) => p.total)

  // ---- The period ----
  const periodInvoices = inv.filter((i) => inRange(i.date))
  const income = sum(periodInvoices, (i) => i.total)
  const incomeReceived = sum(periodInvoices, (i) => i.received)
  const expenseTotal = sum(exp.filter((e) => inRange(e.date)), (e) => e.amount)
  const purchasesBy = (k: "stock" | "asset" | "expense") => sum(pur.filter((p) => p.purpose === k && inRange(p.date)), (p) => p.total)
  const purchases = { stock: purchasesBy("stock"), expense: purchasesBy("expense"), asset: purchasesBy("asset") }
  const costs = round2(expenseTotal + purchases.stock + purchases.expense)
  const chart: Bucket[] = buckets(period, from, to).map((b) => ({
    label: b.label,
    income: sum(inv.filter((i) => i.date >= b.from && i.date <= b.to), (i) => i.total),
    expenses: round2(costOf((d) => d >= b.from && d <= b.to)),
  }))

  // Cash that moved in the period, and what is held at its end (the Wallet, in USD at each entry's rate)
  const moves = wallet.entries.filter((e) => e.date <= to)
  const periodMoves = moves.filter((e) => e.date >= from)
  const cashIn = sum(periodMoves.filter((e) => e.usd > 0), (e) => e.usd)
  const cashOut = sum(periodMoves.filter((e) => e.usd < 0), (e) => -e.usd)
  // The two sides: money in and money out in the period, grouped by what it was
  // Each movement's line: expenses by category (salaries on their own), purchases by what they were for
  // Each movement's line and, under it, its sub-line: expenses by category, purchases by what they were for,
  // customers and suppliers by name. Capital and debts have no sub-lines.
  const placeOf = (e: (typeof periodMoves)[number]): [string, string | null] => {
    switch (e.kind) {
      case "expense":
        return ["expenses", `exp_${e.detail ?? "other"}`]
      case "purchase":
        return ["purchases", `pur_${e.detail ?? "stock"}`]
      case "receipt_in":
      case "invoice":
        return ["customers", e.detail ?? "—"]
      case "receipt_out":
        return ["suppliers", e.detail ?? "—"]
      case "capital":
        return ["capital", null]
      case "debt_in":
        return ["debtsIn", null]
      default:
        return ["debtsOut", null]
    }
  }
  type Item = { date: string; label: string; amount: number; href: string | null }
  type Sub = { key: string; amount: number; count: number; items: Item[] }
  const side = (sign: 1 | -1) => {
    const groups: Record<string, Sub & { subs: Record<string, Sub> }> = {}
    for (const e of periodMoves) {
      if (Math.sign(e.usd) !== sign) continue
      const [top, sub] = placeOf(e)
      const item = { date: e.date, label: e.label, amount: round2(sign * e.usd), href: e.href }
      const g = (groups[top] ??= { key: top, amount: 0, count: 0, items: [], subs: {} })
      g.amount = round2(g.amount + item.amount)
      g.count++
      g.items.push(item)
      if (sub) {
        const s = (g.subs[sub] ??= { key: sub, amount: 0, count: 0, items: [] })
        s.amount = round2(s.amount + item.amount)
        s.count++
        s.items.push(item)
      }
    }
    const byAmount = (x: { amount: number }, y: { amount: number }) => y.amount - x.amount
    return Object.values(groups)
      .map(({ subs, ...g }) => ({ ...g, subs: Object.values(subs).sort(byAmount) }))
      .sort(byAmount)
  }
  const moneyIn = side(1)
  const moneyOut = side(-1)
  const last = moves.at(-1)
  const held = { usd: last?.balanceUsd ?? 0, iqd: last?.balanceIqd ?? 0 }

  // ---- Balance sheet as of `to` ----
  const items = must(inventory).map((i) => ({ kind: i.kind as string, value: num(i.value_usd) }))
  const kindTotal = (k: string) => sum(items.filter((i) => i.kind === k), (i) => i.value)
  const capital = kindTotal("capital")
  const stock = kindTotal("stock")
  const fixedAssets = kindTotal("asset")
  const allDebts = must(debts).map((d) => ({ direction: d.direction as string, left: Math.max(0, num(d.amount_usd) - num(d.paid_usd)) }))
  const unpaidInvoices = sum(inv, (i) => i.due)
  const receivableDebts = sum(allDebts.filter((d) => d.direction === "receivable"), (d) => d.left)
  const receivables = round2(unpaidInvoices + receivableDebts)
  const payables = sum(allDebts.filter((d) => d.direction === "payable"), (d) => d.left)
  const cash = sum(moves, (e) => e.usd)
  const totalAssets = round2(cash + stock + fixedAssets + receivables)
  const totalEquity = round2(totalAssets - payables)
  const zakatPercent = num(must(settings).zakat_percent)
  const zakatBase = Math.max(0, round2(cash + stock + receivables - payables))

  return {
    income,
    incomeReceived,
    incomeUnpaid: round2(income - incomeReceived),
    invoiceCount: periodInvoices.length,
    expenses: expenseTotal,
    purchases,
    costs,
    netProfit: round2(income - costs),
    cashFlow: { in: cashIn, out: cashOut, net: round2(cashIn - cashOut) },
    moneyIn,
    moneyOut,
    opening: round2(sum(moves.filter((e) => e.date < from), (e) => e.usd)),
    chart,
    balance: {
      cash,
      held,
      stock,
      fixedAssets,
      unpaidInvoices,
      receivableDebts,
      receivables,
      totalAssets,
      payables,
      totalLiabilities: payables,
      capital,
      retained: round2(totalEquity - capital),
      totalEquity,
    },
    zakat: { percent: zakatPercent, base: zakatBase, due: round2((zakatBase * zakatPercent) / 100) },
  }
}

export type Report = Awaited<ReturnType<typeof getReport>>
