import { redirect } from "next/navigation"
import { InventoryView } from "@/components/inventory-view"
import { listInventory } from "@/lib/data/records"
import type { InventoryKind } from "@/lib/data/types"
import { REDEFINED } from "@/lib/redefined"

const KINDS = ["stock", "asset"] as const

/** Stock and assets. Capital has its own page here (Capital History); links to its old tab lead there. */
export default async function RedefinedInventoryPage({ searchParams }: PageProps<"/redefined/inventory">) {
  const { tab } = await searchParams
  if (tab === "capital") redirect(`${REDEFINED}/capital`)
  const kind: InventoryKind = tab === "asset" ? "asset" : "stock"
  const all = await listInventory()
  const total = (k: InventoryKind) => all.filter((i) => i.kind === k).reduce((s, i) => s + i.value_usd, 0)
  return <InventoryView kinds={KINDS} kind={kind} items={all.filter((i) => i.kind === kind)} totals={{ capital: 0, stock: total("stock"), asset: total("asset") }} />
}
