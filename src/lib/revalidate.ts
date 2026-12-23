import "server-only"
import { revalidatePath as revalidate } from "next/cache"
import { REDEFINED } from "./redefined"

/** Marks a page as changed in both the official app and the redesign, which show the same data. */
export function revalidatePath(path: string, type?: "page" | "layout") {
  revalidate(path, type)
  revalidate(path === "/" ? REDEFINED : `${REDEFINED}${path}`, type)
}
