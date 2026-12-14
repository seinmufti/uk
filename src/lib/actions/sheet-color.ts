"use server"

import { revalidatePath } from "next/cache"
import { db, must } from "@/lib/db"
import { isSheetColor } from "@/lib/sheet-color"
import { fail, type ActionResult } from "./result"
import { tracked } from "./tracked"

/** Saves the colour an invoice or purchase prints in (null: back to the default). */
async function setSheetColorAction(kind: "sale" | "purchase", id: string, color: string | null): Promise<ActionResult> {
  try {
    if (color !== null && !isSheetColor(color)) throw new Error("Not a colour")
    must(await db().from(kind === "sale" ? "invoices" : "purchases").update({ accent_color: color }).eq("id", id))
    revalidatePath(kind === "sale" ? "/invoices" : "/purchases", "layout")
    return { ok: true }
  } catch (e) {
    return fail(e)
  }
}

export const setSheetColor = tracked(setSheetColorAction)
