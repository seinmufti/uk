"use client"

import { Pencil, Plus } from "lucide-react"
import { Amount } from "@/components/amount"
import Link from "@/components/app-nav"
import { Button, buttonVariants } from "@/components/ui/button"
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { useI18n } from "@/i18n/provider"
import { deleteInventoryItem } from "@/lib/actions/records"
import { formatDate } from "@/lib/dates"
import { INVENTORY_KINDS, type InventoryItem, type InventoryKind } from "@/lib/data/types"
import { plain } from "@/lib/money"
import { cn } from "@/lib/utils"
import { DeleteButton } from "./delete-button"
import { InventoryDialog, useInventoryEditor } from "./inventory-dialog"
import { LinkTabs } from "./link-tabs"
import { PageHeader } from "./page-header"

/**
 * Capital, stock and assets: a tab and a total for each (kinds), and the open one's table.
 * history: only capital's table, as its own page (Capital History), with no tabs or totals.
 */
export function InventoryView({
  kind,
  items,
  totals,
  kinds = INVENTORY_KINDS,
  history = false,
}: {
  kind: InventoryKind
  items: InventoryItem[]
  totals: Record<InventoryKind, number>
  kinds?: readonly InventoryKind[]
  history?: boolean
}) {
  const { t, locale } = useI18n()
  const editor = useInventoryEditor()
  const total = items.reduce((s, i) => s + i.value_usd, 0)

  return (
    <div className="grid gap-4 p-4 md:p-6">
      <PageHeader
        title={t(history ? "inventory.capitalHistory" : "inventory.title")}
        tabs={!history && <LinkTabs active={kind} tabs={kinds.map((k) => ({ value: k, href: `/inventory?tab=${k}`, label: t(`inventory.kind.${k}`) }))} />}
        actions={
          // Stock comes only from purchases: adding stock is making a purchase
          kind === "stock" ? (
            <Link href="/purchases/new" className={buttonVariants()}>
              <Plus /> {t("purchases.new")}
            </Link>
          ) : (
            <Button onClick={() => editor.openNew({ kind })}>
              <Plus /> {t(history ? "inventory.newCapital" : "inventory.new")}
            </Button>
          )
        }
      />
      {!history && <div className={cn("grid gap-3", kinds.length === 3 ? "sm:grid-cols-3" : "sm:grid-cols-2")}>
        {kinds.map((k) => (
          <Link key={k} href={`/inventory?tab=${k}`} className="rounded-lg border p-3 transition-colors hover:bg-muted/50">
            <div className="text-xs text-muted-foreground">{t(`inventory.kind.${k}`)}</div>
            <div className="text-lg font-semibold tabular-nums"><Amount usd={totals[k]} /></div>
          </Link>
        ))}
      </div>}
      <div className="rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t("common.name")}</TableHead>
              <TableHead className="text-end">{t("common.qty")}</TableHead>
              <TableHead className="text-end">{t("inventory.value")}</TableHead>
              <TableHead className="hidden sm:table-cell">{t("common.date")}</TableHead>
              <TableHead className="hidden md:table-cell">{t("common.notes")}</TableHead>
              <TableHead className="w-20" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} className="py-8 text-center text-muted-foreground">
                  {t("inventory.empty")}
                </TableCell>
              </TableRow>
            )}
            {items.map((item) => (
              <TableRow key={item.id}>
                <TableCell className="font-medium">{item.name}</TableCell>
                <TableCell className="text-end tabular-nums">{plain(item.qty, 3)}</TableCell>
                <TableCell className="text-end tabular-nums"><Amount usd={item.value_usd} currency={item.currency} rate={item.rate_per_100} /></TableCell>
                <TableCell className="hidden sm:table-cell">{formatDate(item.date, locale)}</TableCell>
                <TableCell className="hidden max-w-64 truncate text-muted-foreground md:table-cell">
                  {item.source_purchase_id ? (
                    <Link href={`/purchases/${item.source_purchase_id}`} className="underline-offset-4 hover:underline">
                      {t("nav.purchases")}
                    </Link>
                  ) : (
                    item.notes
                  )}
                </TableCell>
                <TableCell>
                  {/* Stock from a purchase is changed on its purchase */}
                  {!item.source_purchase_id && <div className="flex justify-end gap-1">
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={t("common.edit")}
                      onClick={() =>
                        editor.openEdit(item.id, { kind: item.kind, name: item.name, qty: String(item.qty), value_usd: String(item.value_usd), date: item.date, notes: item.notes ?? "", currency: item.currency, rate_per_100: item.rate_per_100 })
                      }
                    >
                      <Pencil />
                    </Button>
                    <DeleteButton action={() => deleteInventoryItem(item.id)} />
                  </div>}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
          {items.length > 0 && (
            <TableFooter>
              <TableRow>
                <TableCell colSpan={2}>{t("inventory.totalValue")}</TableCell>
                <TableCell className="text-end font-semibold tabular-nums"><Amount usd={total} /></TableCell>
                <TableCell colSpan={3} />
              </TableRow>
            </TableFooter>
          )}
        </Table>
      </div>

      <InventoryDialog editor={editor} capital={history} />
    </div>
  )
}
