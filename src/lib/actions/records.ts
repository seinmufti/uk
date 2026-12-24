"use server"

import { tracked } from "./tracked"
import { revalidatePath } from "@/lib/revalidate"
import { z } from "zod"
import { db, must } from "@/lib/db"
import { INVENTORY_KINDS } from "@/lib/data/types"
import { round6 } from "@/lib/money"
import { fail, type ActionResult } from "./result"

// Inventory, debts and expenses: simple rows with add / edit / delete.

const optionalText = z.string().trim().nullable().optional()
const message = (e: unknown) => (e instanceof z.ZodError ? e.issues[0].message : e)

/** Marks the changed pages; a debt is also on its customer's or supplier's account */
function refresh(paths: string[]) {
  for (const p of paths) revalidatePath(p)
  if (paths.includes("/debts")) for (const p of ["/customers/account", "/suppliers/account"]) revalidatePath(p, "layout")
}

async function upsert(table: string, id: string | null, values: Record<string, unknown>, paths: string[]): Promise<ActionResult> {
  if (id) must(await db().from(table).update(values).eq("id", id))
  else must(await db().from(table).insert(values))
  refresh(paths)
  return { ok: true }
}

async function remove(table: string, id: string, paths: string[]): Promise<ActionResult> {
  try {
    must(await db().from(table).delete().eq("id", id))
    refresh(paths)
    return { ok: true }
  } catch (e) {
    return fail(e)
  }
}

// ---- Inventory ----

const InventorySchema = z.object({
  kind: z.enum(INVENTORY_KINDS),
  name: z.string().trim().min(1, "Name is required"),
  qty: z.coerce.number().min(0),
  value_usd: z.coerce.number().transform(round6),
  date: z.string().min(1),
  notes: optionalText,
  // The currency it was typed in and the rate then (amounts are in USD, to 6 decimals, so IQD comes back exactly)
  currency: z.enum(["usd", "iqd"]).default("usd"),
  rate_per_100: z.coerce.number().positive().nullable().optional(),
})
export type InventoryInput = z.input<typeof InventorySchema>
// Capital is money in the wallet too, and has its own page in the redesign (/capital)
const INVENTORY_PATHS = ["/inventory", "/capital", "/wallet", "/reports"]

async function saveInventoryItemAction(id: string | null, input: InventoryInput) {
  try {
    const values = InventorySchema.parse(input)
    // Stock comes only from purchases
    if (values.kind === "stock") throw new Error("Stock is added by making a purchase")
    if (id && must(await db().from("inventory_items").select("source_purchase_id").eq("id", id).single()).source_purchase_id)
      throw new Error("This comes from a purchase: change the purchase")
    return await upsert("inventory_items", id, values, INVENTORY_PATHS)
  } catch (e) {
    return fail(message(e))
  }
}
async function deleteInventoryItemAction(id: string): Promise<ActionResult> {
  try {
    if (must(await db().from("inventory_items").select("source_purchase_id").eq("id", id).single()).source_purchase_id)
      throw new Error("This comes from a purchase: delete or change the purchase")
    return await remove("inventory_items", id, INVENTORY_PATHS)
  } catch (e) {
    return fail(e)
  }
}

// ---- Debts ----

const DebtSchema = z.object({
  direction: z.enum(["receivable", "payable"]),
  party: z.string().trim().min(1, "Name is required"),
  amount_usd: z.coerce.number().positive("Amount is required").transform(round6),
  date: z.string().min(1),
  due_date: z.string().nullable().optional(),
  notes: optionalText,
  // The currency it was typed in and the rate then (amounts are in USD, to 6 decimals, so IQD comes back exactly)
  currency: z.enum(["usd", "iqd"]).default("usd"),
  rate_per_100: z.coerce.number().positive().nullable().optional(),
})
export type DebtInput = z.input<typeof DebtSchema>
const DEBT_PATHS = ["/debts", "/reports"]

async function saveDebtAction(id: string | null, input: DebtInput) {
  try {
    const values = DebtSchema.parse(input)
    return await upsert("debts", id, { ...values, due_date: values.due_date || null }, DEBT_PATHS)
  } catch (e) {
    return fail(message(e))
  }
}

/** Adds a payment to a debt (never more than what's left). */
async function payDebtAction(id: string, amount: number): Promise<ActionResult> {
  try {
    if (!(amount > 0)) throw new Error("Amount is required")
    const debt = must(await db().from("debts").select("amount_usd, paid_usd").eq("id", id).single())
    const paid = Math.min(Number(debt.amount_usd), round6(Number(debt.paid_usd) + amount))
    must(await db().from("debts").update({ paid_usd: paid }).eq("id", id))
    refresh(DEBT_PATHS)
    return { ok: true }
  } catch (e) {
    return fail(e)
  }
}
const deleteDebtAction = async (id: string) => remove("debts", id, DEBT_PATHS)

// ---- Expenses ----

const ExpenseSchema = z.object({
  date: z.string().min(1),
  category: z.string().min(1),
  description: z.string().trim().min(1, "Description is required"),
  amount_usd: z.coerce.number().positive("Amount is required").transform(round6),
  recurring: z.boolean(),
  // The currency it was typed in and the rate then (amounts are in USD, to 6 decimals, so IQD comes back exactly)
  currency: z.enum(["usd", "iqd"]).default("usd"),
  rate_per_100: z.coerce.number().positive().nullable().optional(),
})
export type ExpenseInput = z.input<typeof ExpenseSchema>
const EXPENSE_PATHS = ["/expenses", "/reports"]

async function saveExpenseAction(id: string | null, input: ExpenseInput) {
  try {
    return await upsert("expenses", id, ExpenseSchema.parse(input), EXPENSE_PATHS)
  } catch (e) {
    return fail(message(e))
  }
}
async function deleteExpenseAction(id: string): Promise<ActionResult> {
  // A salary expense belongs to its payroll row: un-pay it there instead
  const row = await db().from("expenses").select("payroll_id").eq("id", id).maybeSingle()
  if (row.data?.payroll_id) return fail("This is a paid salary. Un-pay it in Payroll instead.")
  return remove("expenses", id, EXPENSE_PATHS)
}

// ---- Settings ----

async function saveZakatPercentAction(percent: number): Promise<ActionResult> {
  try {
    const zakat_percent = z.coerce.number().min(0).max(100).parse(percent)
    must(await db().from("settings").update({ zakat_percent }).eq("id", 1))
    revalidatePath("/reports")
    return { ok: true }
  } catch (e) {
    return fail(message(e))
  }
}

// Each action is one change in the history (undo / redo as a unit)
export const saveInventoryItem = tracked(saveInventoryItemAction)
export const saveDebt = tracked(saveDebtAction)
export const payDebt = tracked(payDebtAction)
export const saveExpense = tracked(saveExpenseAction)
export const saveZakatPercent = tracked(saveZakatPercentAction)
export const deleteInventoryItem = tracked(deleteInventoryItemAction)
export const deleteDebt = tracked(deleteDebtAction)
export const deleteExpense = tracked(deleteExpenseAction)
