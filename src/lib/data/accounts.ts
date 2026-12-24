import "server-only"
import { cache } from "react"
import { docNumber, num, usdToIqd } from "@/lib/money"
import { listInvoices } from "./invoices"
import { listParties, type PartyTable } from "./parties"
import { listPurchases } from "./purchases"
import { listReceipts } from "./receipts"
import { listDebts } from "./records"
import type { AmountCurrency, Party, Receipt } from "./types"

/** Money in each currency it was written in: never converted or added together */
export type Money = { usd: number; iqd: number }
/** An invoice, a purchase or a debt written by hand, with its amounts in its own currency */
export type AccountEntry = {
  id: string
  /** Its page (a hand-written debt has none) */
  href: string | null
  label: string
  date: string
  due_date: string | null
  currency: AmountCurrency
  total: number
  paid: number
  left: number
  /** Records a payment for it; null when nothing is left */
  payHref: string | null
  /** The debt its payments are recorded on (a purchase's, or the hand-written debt itself) */
  debt_id: string | null
  /** An IQD one's own rate */
  rate: number | null
}
/** A receipt in the currency of the invoice it paid, so total − payments = what's left */
export type AccountPayment = { receipt: Receipt; amount: number }
/** other: paid without a receipt (when it was bought, or on the Debts page) */
export type PaidEntry = AccountEntry & { payments: AccountPayment[]; other: number }
export type AccountPage = Omit<Account, "entries"> & { entries: PaidEntry[]; onAccount: Receipt[] }
export type Account = Party & { total: Money; paid: Money; debt: Money; entries: AccountEntry[] }

const none = (): Money => ({ usd: 0, iqd: 0 })
const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase()

/**
 * Each customer's (or supplier's) account: everything invoiced, what's paid of it, and what's still owed.
 * Debts written by hand on the Debts page count too: they hold only a name, so they're matched by it.
 */
export const listAccounts = cache(async (table: PartyTable): Promise<Account[]> => {
  const sale = table === "customers"
  const [parties, docs, debts] = await Promise.all([
    listParties(table, { all: true }),
    sale ? listInvoices().then((all) => all.filter((i) => i.doc_type !== "quotation")) : listPurchases(),
    listDebts(sale ? "receivable" : "payable"),
  ])
  const accounts = new Map<string, Account>(parties.map((p) => [p.id, { ...p, total: none(), paid: none(), debt: none(), entries: [] }]))
  const add = (account: Account | undefined, e: Pick<AccountEntry, "id" | "href" | "label" | "date" | "due_date" | "payHref" | "debt_id">, total: number, paid: number, iqdRate: number | null) => {
    if (!account) return
    const currency = iqdRate ? "iqd" : "usd"
    const own = (n: number) => (iqdRate ? Math.round(usdToIqd(n, iqdRate)) : n)
    const left = Math.max(0, own(total) - own(paid))
    const owed = left > 0.005 ? left : 0
    account.entries.push({ ...e, currency, rate: iqdRate, total: own(total), paid: own(paid), left: owed, payHref: owed ? e.payHref : null })
    account.total[currency] += own(total)
    account.paid[currency] += own(paid)
    account.debt[currency] += owed
  }
  // What's left of a purchase is paid through its own debt (already counted in the purchase)
  const debtOf = new Map(debts.filter((d) => d.purchase_id).map((d) => [d.purchase_id, d.id]))
  for (const d of docs) {
    if (!d.customer_id) continue
    const debt = debtOf.get(d.id)
    const payHref = sale ? `/receipts/new?kind=in&invoice=${d.id}` : debt ? `/receipts/new?kind=out&debt=${debt}` : null
    add(
      accounts.get(d.customer_id),
      { id: d.id, href: `/${sale ? "invoices" : "purchases"}/${d.id}`, label: `#${docNumber(d.number)}`, date: d.date, due_date: d.due_date, payHref, debt_id: debt ?? null },
      d.total_usd,
      d.amount_paid_usd,
      d.currency_mode === "iqd" ? d.rate_per_100 : null,
    )
  }
  for (const d of debts) {
    if (d.purchase_id) continue
    add(
      [...accounts.values()].find((a) => same(a.name, d.party)),
      { id: d.id, href: null, label: d.notes ?? "", date: d.date, due_date: d.due_date, payHref: `/receipts/new?kind=${sale ? "in" : "out"}&debt=${d.id}`, debt_id: d.id },
      d.amount_usd,
      d.paid_usd,
      d.currency === "iqd" ? num(d.rate_per_100) || null : null,
    )
  }
  // An archived one is only here while something is still owed
  return [...accounts.values()].filter((a) => !a.archived || a.debt.usd > 0 || a.debt.iqd > 0)
})

/** One account: unpaid first, then the newest, each with the payments made on it; onAccount: receipts for none of them */
export async function getAccount(table: PartyTable, id: string): Promise<AccountPage | null> {
  const [accounts, receipts] = await Promise.all([listAccounts(table), listReceipts()])
  const account = accounts.find((a) => a.id === id)
  if (!account) return null
  const used = new Set<string>()
  const entries = account.entries.map((e): PaidEntry => {
    const own = (n: number) => (e.rate ? Math.round(usdToIqd(n, e.rate)) : n)
    const payments = receipts
      .filter((r) => r.invoice_id === e.id || (!!r.debt_id && r.debt_id === e.debt_id))
      .map((receipt) => ({ receipt, amount: own(receipt.amount_usd) }))
      .sort((a, b) => a.receipt.date.localeCompare(b.receipt.date) || a.receipt.number - b.receipt.number)
    for (const p of payments) used.add(p.receipt.id)
    const other = e.paid - payments.reduce((sum, p) => sum + p.amount, 0)
    // Dinars are rounded one by one, so a dinar or two isn't a payment
    return { ...e, payments, other: other > (e.currency === "iqd" ? 5 : 0.005) ? other : 0 }
  })
  return {
    ...account,
    entries: entries.sort((a, b) => Number(b.left > 0) - Number(a.left > 0) || b.date.localeCompare(a.date) || b.label.localeCompare(a.label)),
    onAccount: receipts.filter((r) => (table === "customers" ? r.customer_id : r.supplier_id) === id && !used.has(r.id)),
  }
}
