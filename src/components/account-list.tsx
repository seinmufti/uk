"use client"

import { Search } from "lucide-react"
import { useSelectedLayoutSegment } from "next/navigation"
import { useState } from "react"
import { Input } from "@/components/ui/input"
import { useI18n } from "@/i18n/provider"
import type { Money } from "@/lib/data/accounts"
import { cn } from "@/lib/utils"
import { MoneyLines, OWED } from "./account-money"
import { HoverLink } from "./hover-link"

export type AccountRow = { id: string; name: string; phone: string | null; debt: Money }
const owes = (r: AccountRow) => r.debt.usd > 0 || r.debt.iqd > 0

/** Customers (or suppliers) and what's owed, the biggest debt first (rows come sorted). */
export function AccountList({ table, rows }: { table: "customers" | "suppliers"; rows: AccountRow[] }) {
  const { t } = useI18n()
  const [query, setQuery] = useState("")
  const selected = useSelectedLayoutSegment()
  const q = query.trim().toLowerCase()
  const shown = q ? rows.filter((r) => `${r.name} ${r.phone ?? ""}`.toLowerCase().includes(q)) : rows
  const total: Money = { usd: rows.reduce((s, r) => s + r.debt.usd, 0), iqd: rows.reduce((s, r) => s + r.debt.iqd, 0) }
  return (
    <>
      <div className="border-b px-3 py-3">
        <div className="text-xs text-muted-foreground">{t("nav.debts")}</div>
        <MoneyLines money={total} className={cn("text-xl font-semibold", rows.some(owes) && OWED)} />
      </div>
      <div className="relative border-b p-2">
        <Search className="pointer-events-none absolute start-4.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t("common.search")} className="ps-8" />
      </div>
      <div className="min-h-0 flex-1 overflow-auto">
        {shown.length === 0 && <p className="p-6 text-center text-sm text-muted-foreground">{rows.length ? t("common.noData") : t(`${table}.empty`)}</p>}
        {shown.map((r) => (
          <HoverLink
            key={r.id}
            href={`/${table}/account/${r.id}`}
            className={cn("flex items-center justify-between gap-3 border-b px-3 py-3 transition-colors hover:bg-muted/60", selected === r.id && "bg-accent shadow-[inset_3px_0_0_var(--primary)]")}
          >
            <span className="min-w-0 truncate font-medium">{r.name}</span>
            <MoneyLines money={r.debt} className={cn("shrink-0 text-sm font-medium", owes(r) ? OWED : "text-muted-foreground")} />
          </HoverLink>
        ))}
      </div>
    </>
  )
}
