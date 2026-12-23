"use server"

import { revalidatePath } from "@/lib/revalidate"
import { z } from "zod"
import { getSession } from "@/lib/auth"
import { db, must } from "@/lib/db"
import { fail, type ActionResult } from "./result"

const refresh = () => revalidatePath("/", "layout")

/** Admin only (and the demo, where nothing is real) */
async function allowed() {
  const me = await getSession()
  if (!me || !(me.admin || me.userId === "demo")) throw new Error("Admins only")
}

/** Adds a category (key null) or renames one. An empty name puts a built-in one back to its own name. */
export async function saveCategory(key: string | null, name: string): Promise<ActionResult<{ key: string }>> {
  try {
    // Anyone signed in can add one (from the expense form); renaming is for admins
    if (key) await allowed()
    else if (!(await getSession())) throw new Error("Not signed in")
    const clean = z.string().trim().max(60).parse(name)
    if (key) must(await db().from("expense_categories").update({ name: clean || null }).eq("key", key))
    else {
      if (!clean) throw new Error("Name is required")
      const last = must(await db().from("expense_categories").select("sort").order("sort", { ascending: false }).limit(1).maybeSingle())
      // The same name twice is the same category
      const all = must(await db().from("expense_categories").select("key, name"))
      const same = all.find((c) => c.name?.trim().toLowerCase() === clean.toLowerCase())
      if (same) return { ok: true, key: same.key }
      const newKey = `c${Date.now().toString(36)}`
      must(await db().from("expense_categories").insert({ key: newKey, name: clean, sort: (last?.sort ?? 0) + 1 }))
      refresh()
      return { ok: true, key: newKey }
    }
    refresh()
    return { ok: true, key }
  } catch (e) {
    return fail(e)
  }
}

/** Removes a category no expense uses (Salaries stays: payroll uses it). */
export async function deleteCategory(key: string): Promise<ActionResult> {
  try {
    await allowed()
    if (key === "salaries") throw new Error("Salaries is used by payroll")
    const used = must(await db().from("expenses").select("id").eq("category", key).limit(1))
    if (used.length) throw new Error("Expenses use this category: move them to another first")
    must(await db().from("expense_categories").delete().eq("key", key))
    refresh()
    return { ok: true }
  } catch (e) {
    return fail(e)
  }
}

/** Moves a category up or down in the list. */
export async function moveCategory(key: string, dir: -1 | 1): Promise<ActionResult> {
  try {
    await allowed()
    const rows = must(await db().from("expense_categories").select("key, sort").order("sort").order("created_at"))
    const i = rows.findIndex((r) => r.key === key)
    const j = i + dir
    if (i < 0 || j < 0 || j >= rows.length) return { ok: true }
    ;[rows[i], rows[j]] = [rows[j], rows[i]]
    for (const [n, r] of rows.entries()) must(await db().from("expense_categories").update({ sort: n + 1 }).eq("key", r.key))
    refresh()
    return { ok: true }
  } catch (e) {
    return fail(e)
  }
}
