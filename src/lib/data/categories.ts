import "server-only"
import { db } from "@/lib/db"
import { EXPENSE_CATEGORIES } from "./types"

/** An expense category: a built-in one shows in the app's language until renamed (name null). */
export type ExpenseCategoryRow = { key: string; name: string | null; sort: number }

/** The expense categories, in their order (edited in Admin); the built-in ones if the list can't be read. */
export async function listExpenseCategories(): Promise<ExpenseCategoryRow[]> {
  const { data, error } = await db().from("expense_categories").select("key, name, sort").order("sort").order("created_at")
  if (error || !data) return EXPENSE_CATEGORIES.map((key, i) => ({ key, name: null, sort: i + 1 }))
  return data
}
