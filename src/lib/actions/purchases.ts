"use server"

import { tracked } from "./tracked"
import { revalidatePath } from "@/lib/revalidate"
import { z } from "zod"
import { DocSchema, settle, type DocInput } from "@/lib/doc-schema"
import { PURCHASE_PURPOSES, type PurchasePurpose } from "@/lib/data/types"
import { isSheetColor } from "@/lib/sheet-color"
import { db, must } from "@/lib/db"
import { getPurchase, nextPurchaseNumber } from "@/lib/data/purchases"
import { num, round2, round6 } from "@/lib/money"
import { fail, type ActionResult } from "./result"

export type PurchaseInput = DocInput & { purpose?: PurchasePurpose; accent_color?: string | null }

const refresh = () => {
  revalidatePath("/purchases", "layout")
  revalidatePath("/expenses")
  revalidatePath("/debts")
  revalidatePath("/suppliers", "layout")
  revalidatePath("/inventory")
  revalidatePath("/reports")
}

/**
 * A purchase not paid in full keeps one payable debt in step with it (total − paid when bought). Payments
 * made later go on that debt and are kept, so a debt that has been paid on is never removed.
 */
async function syncPayable(purchaseId: string) {
  const p = await getPurchase(purchaseId)
  if (!p) return
  const { data: existing } = await db().from("debts").select("id, paid_usd").eq("purchase_id", purchaseId).maybeSingle()
  // p.amount_paid_usd includes the debt's payments; the debt itself is what was left when bought
  const owed = round2(p.total_usd - (p.amount_paid_usd - num(existing?.paid_usd)))
  if (owed <= 0) {
    if (existing) must(await db().from("debts").delete().eq("id", existing.id))
    return
  }
  const values = {
    direction: "payable",
    party: p.customer?.name ?? "—",
    supplier_id: p.customer_id,
    purchase_id: p.id,
    amount_usd: owed,
    date: p.date,
    due_date: p.due_date,
    notes: `Purchase #${String(p.number).padStart(4, "0")}`,
  }
  if (existing) must(await db().from("debts").update(values).eq("id", existing.id))
  else must(await db().from("debts").insert(values))
}

/**
 * Stock and assets come only from purchases: a purchase bought for stock (or assets) has its lines as Stock
 * (or Assets) rows, kept in step whenever it's saved (in its currency and rate) and gone when it's deleted.
 * One bought for expenses has none: it shows on the Expenses page.
 */
async function syncStock(purchaseId: string) {
  const p = await getPurchase(purchaseId)
  if (!p) return
  must(await db().from("inventory_items").delete().eq("source_purchase_id", purchaseId))
  const lines = p.purpose === "expense" ? [] : p.items.filter((i) => i.qty > 0 || i.total_usd > 0)
  if (lines.length)
    must(
      await db()
        .from("inventory_items")
        .insert(
          lines.map((i) => ({
            kind: p.purpose,
            name: i.description,
            qty: i.qty,
            value_usd: round6(i.total_usd),
            date: p.date,
            source_purchase_id: p.id,
            currency: p.currency_mode === "iqd" ? "iqd" : "usd",
            rate_per_100: p.rate_per_100,
          })),
        ),
    )
  must(await db().from("purchases").update({ sent_to_inventory: true }).eq("id", purchaseId))
}

async function savePurchaseAction(id: string | null, input: PurchaseInput): Promise<ActionResult<{ id: string; number: number }>> {
  try {
    const { purpose: givenPurpose, accent_color: givenColor, ...doc } = input
    // The colour it prints in (null: the default)
    const accent_color = isSheetColor(givenColor) ? givenColor : null
    const purpose = z.enum(PURCHASE_PURPOSES).default("stock").parse(givenPurpose)
    const parsed = DocSchema.parse(doc)
    const { items: lines, customer_id, ...rest } = parsed
    const m = settle(parsed)
    // The form's "paid" counts payments already made on the purchase's debt; only the rest was paid when bought
    const debtPaid = id ? num(must(await db().from("debts").select("paid_usd").eq("purchase_id", id).maybeSingle())?.paid_usd) : 0
    const upfront = round6(Math.max(0, m.paid - debtPaid))
    // Stored as the purchase's own columns: supplier, unit cost; "debt" while something is still owed
    const row_values = { ...rest, purpose, accent_color, supplier_id: customer_id, discount_usd: m.discount, amount_paid_usd: upfront, due_date: m.due_date, payment_status: m.fullyPaid ? "paid" : "debt" }
    const items = lines.map((i) => ({ description: i.description, qty: i.qty, unit_cost_usd: i.unit_price_usd }))
    let row: { id: string; number: number }
    if (id) {
      row = must(await db().from("purchases").update(row_values).eq("id", id).select("id, number").single())
      must(await db().from("purchase_items").delete().eq("purchase_id", id))
    } else {
      for (let attempt = 0; ; attempt++) {
        const number = await nextPurchaseNumber()
        const res = await db().from("purchases").insert({ ...row_values, number }).select("id, number").single()
        if (!res.error) {
          row = res.data
          break
        }
        if (res.error.code !== "23505" || attempt > 3) throw new Error(res.error.message)
      }
    }
    must(await db().from("purchase_items").insert(items.map((item, sort) => ({ ...item, sort, purchase_id: row.id }))))
    await syncPayable(row.id)
    await syncStock(row.id)
    refresh()
    return { ok: true, ...row }
  } catch (e) {
    return fail(e instanceof z.ZodError ? e.issues[0].message : e)
  }
}

async function deletePurchaseAction(id: string): Promise<ActionResult> {
  try {
    // Payments made on its debt would be left paying nothing
    const debt = must(await db().from("debts").select("id").eq("purchase_id", id))
    const paid = debt.length ? must(await db().from("receipts").select("id").in("debt_id", debt.map((d) => d.id)).limit(1)) : []
    if (paid.length) throw new Error("Payments were recorded for this purchase. Delete those receipts first.")
    // Its stock goes with it
    must(await db().from("inventory_items").delete().eq("source_purchase_id", id))
    must(await db().from("purchases").delete().eq("id", id))
    refresh()
    return { ok: true }
  } catch (e) {
    return fail(e)
  }
}

// Each action is one change in the history (undo / redo as a unit)
export const savePurchase = tracked(savePurchaseAction)
export const deletePurchase = tracked(deletePurchaseAction)
