import { InventoryView } from "@/components/inventory-view"
import { listInventory } from "@/lib/data/records"

/** Capital History (Home → Tables): every time money was put into the business, to look up, add or correct. */
export default async function CapitalHistoryPage() {
  const items = await listInventory("capital")
  return <InventoryView history kind="capital" items={items} totals={{ capital: 0, stock: 0, asset: 0 }} />
}
