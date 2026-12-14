import "server-only"
import { db, must } from "@/lib/db"
import { highestNumberEver } from "./history"
import { num, round6 } from "@/lib/money"
import type { Invoice, InvoiceItem, InvoiceRow } from "./types"

// Kept to 6 decimals so IQD invoices convert back to exact IQD
const sumItems = (items: { total_usd: unknown }[]) => round6(items.reduce((s, i) => s + num(i.total_usd), 0))
/** The invoice total: its lines minus the discount (never below zero) */
const afterDiscount = (subtotal: number, discount: unknown) => round6(Math.max(0, subtotal - num(discount)))

export async function listInvoices(): Promise<InvoiceRow[]> {
  const rows = must(
    await db().from("invoices").select("id, number, date, due_date, status, customer_id, currency_mode, rate_per_100, amount_paid_usd, discount_usd, doc_type, customers(name), invoice_items(total_usd)").order("number", { ascending: false }),
  ) as unknown as { id: string; number: number; date: string; due_date: string | null; status: "paid" | "unpaid"; customer_id: string | null; currency_mode: Invoice["currency_mode"]; rate_per_100: string; amount_paid_usd: string; discount_usd: string; doc_type: Invoice["doc_type"]; customers: { name: string } | null; invoice_items: { total_usd: string }[] }[]
  return rows.map((r) => ({
    id: r.id,
    number: r.number,
    date: r.date,
    due_date: r.due_date,
    status: r.status,
    customer_id: r.customer_id,
    customer_name: r.customers?.name ?? null,
    currency_mode: r.currency_mode,
    rate_per_100: num(r.rate_per_100),
    amount_paid_usd: num(r.amount_paid_usd),
    total_usd: afterDiscount(sumItems(r.invoice_items), r.discount_usd),
    doc_type: r.doc_type ?? "payment",
  }))
}

export async function getInvoice(id: string): Promise<Invoice | null> {
  const { data } = await db()
    .from("invoices")
    .select("*, customer:customers(*), invoice_items(id, description, qty, unit_price_usd, total_usd, sort)")
    .eq("id", id)
    .maybeSingle()
  if (!data) return null
  const items: InvoiceItem[] = [...data.invoice_items]
    .sort((a: { sort: number }, b: { sort: number }) => a.sort - b.sort)
    .map((i: Record<string, unknown>) => ({ id: i.id as string, description: i.description as string, qty: num(i.qty), unit_price_usd: i.unit_price_usd == null ? round6(num(i.total_usd) / (num(i.qty) || 1)) : num(i.unit_price_usd), total_usd: num(i.total_usd) }))
  return {
    id: data.id,
    number: data.number,
    date: data.date,
    due_date: data.due_date ?? null,
    customer_id: data.customer_id,
    customer: data.customer,
    rate_per_100: num(data.rate_per_100),
    currency_mode: data.currency_mode ?? "usd_iqd",
    amount_paid_usd: num(data.amount_paid_usd),
    status: data.status,
    notes: data.notes,
    items,
    subtotal_usd: sumItems(items),
    discount_usd: num(data.discount_usd),
    total_usd: afterDiscount(sumItems(items), data.discount_usd),
    doc_type: data.doc_type ?? "payment",
    accent_color: data.accent_color ?? null,
  }
}

export async function nextInvoiceNumber() {
  const { data } = await db().from("invoices").select("number").order("number", { ascending: false }).limit(1).maybeSingle()
  return Math.max(data?.number ?? 0, await highestNumberEver("invoices")) + 1
}
