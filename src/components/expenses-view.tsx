"use client"

import { Copy, Pencil, Plus, Repeat } from "lucide-react"
import { Amount } from "@/components/amount"
import { useRouter } from "next/navigation"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { useI18n } from "@/i18n/provider"
import { deleteExpense } from "@/lib/actions/records"
import { formatDate } from "@/lib/dates"
import type { Expense, PurchaseRow } from "@/lib/data/types"
import { useCategories } from "./categories-provider"
import Link from "next/link"
import { docNumber } from "@/lib/money"
import { DateInput } from "./date-input"
import { DeleteButton } from "./delete-button"
import { Field, NativeSelect } from "./form-bits"
import { PageHeader } from "./page-header"
import { ExpenseDialog, useExpenseEditor } from "./expense-dialog"

export function ExpensesView({ expenses, purchases = [], from, to, category }: { expenses: Expense[]; purchases?: PurchaseRow[]; from: string; to: string; category: string }) {
  const { t, locale } = useI18n()
  const router = useRouter()
  const editor = useExpenseEditor()
  const { categories, label } = useCategories()
  const total = expenses.reduce((s, e) => s + e.amount_usd, 0) + purchases.reduce((s, p) => s + p.total_usd, 0)
  const empty = expenses.length === 0 && purchases.length === 0

  const filter = (patch: Record<string, string>) => {
    const params = new URLSearchParams({ from, to, category, ...patch })
    if (!params.get("category")) params.delete("category")
    router.push(`/expenses?${params}`)
  }

  return (
    <div className="grid gap-4 p-4 md:p-6">
      <PageHeader
        title={t("expenses.title")}
        actions={
          <Button onClick={() => editor.openNew()}>
            <Plus /> {t("expenses.new")}
          </Button>
        }
      />
      <div className="flex flex-wrap items-end gap-3">
        <Field label={t("common.from")}>
          <DateInput value={from} onChange={(e) => e.target.value && filter({ from: e.target.value })} className="w-40" />
        </Field>
        <Field label={t("common.to")}>
          <DateInput value={to} onChange={(e) => e.target.value && filter({ to: e.target.value })} className="w-40" />
        </Field>
        <Field label={t("common.category")}>
          <NativeSelect value={category} onChange={(e) => filter({ category: e.target.value })} className="w-44">
            <option value="">{t("common.all")}</option>
            {categories.map((c) => (
              <option key={c.key} value={c.key}>
                {label(c.key)}
              </option>
            ))}
          </NativeSelect>
        </Field>
        <div className="ms-auto rounded-lg border px-3 py-1.5 text-end">
          <div className="text-xs text-muted-foreground">{t("expenses.totalInRange")}</div>
          <div className="font-semibold tabular-nums"><Amount usd={total} /></div>
        </div>
      </div>

      <div className="rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t("common.date")}</TableHead>
              <TableHead>{t("common.description")}</TableHead>
              <TableHead className="hidden sm:table-cell">{t("common.category")}</TableHead>
              <TableHead className="text-end">{t("common.amount")}</TableHead>
              <TableHead className="w-28" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {empty && (
              <TableRow>
                <TableCell colSpan={5} className="py-8 text-center text-muted-foreground">
                  {t("expenses.empty")}
                </TableCell>
              </TableRow>
            )}
            {expenses.map((e) => (
              <TableRow key={e.id}>
                <TableCell className="whitespace-nowrap">{formatDate(e.date, locale)}</TableCell>
                <TableCell>
                  <span className="font-medium">{e.description}</span>
                  {e.recurring && (
                    <Badge variant="secondary" className="ms-2 gap-1">
                      <Repeat className="size-3" /> {t("expenses.recurringShort")}
                    </Badge>
                  )}
                </TableCell>
                <TableCell className="hidden sm:table-cell">{label(e.category)}</TableCell>
                <TableCell className="text-end tabular-nums"><Amount usd={e.amount_usd} currency={e.currency} rate={e.rate_per_100} /></TableCell>
                <TableCell>
                  <div className="flex justify-end gap-1">
                    {/* Running costs: add this month's copy in one click */}
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      title={t("common.add")}
                      aria-label={t("common.add")}
                      onClick={() => editor.openNew({ category: e.category, description: e.description, amount_usd: String(e.amount_usd), recurring: e.recurring, currency: e.currency, rate_per_100: e.rate_per_100 })}
                    >
                      <Copy />
                    </Button>
                    {!e.payroll_id && (
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label={t("common.edit")}
                        onClick={() =>
                          editor.openEdit(e.id, { date: e.date, category: e.category, description: e.description, amount_usd: String(e.amount_usd), recurring: e.recurring, currency: e.currency, rate_per_100: e.rate_per_100 })
                        }
                      >
                        <Pencil />
                      </Button>
                    )}
                    {/* A salary expense goes away by un-paying it in Payroll */}
                    {!e.payroll_id && <DeleteButton action={() => deleteExpense(e.id)} />}
                  </div>
                </TableCell>
              </TableRow>
            ))}
            {/* Purchases bought for expenses: changed on the purchase */}
            {purchases.map((p) => (
              <TableRow key={p.id}>
                <TableCell className="whitespace-nowrap">{formatDate(p.date, locale)}</TableCell>
                <TableCell>
                  <Link href={`/purchases/${p.id}`} className="font-medium underline-offset-4 hover:underline">
                    #{docNumber(p.number)}
                    {p.customer_name ? ` · ${p.customer_name}` : ""}
                  </Link>
                </TableCell>
                <TableCell className="hidden sm:table-cell">{t("nav.purchases")}</TableCell>
                <TableCell className="text-end tabular-nums"><Amount usd={p.total_usd} rate={p.rate_per_100} mode={p.currency_mode} /></TableCell>
                <TableCell />
              </TableRow>
            ))}
          </TableBody>
          {!empty && (
            <TableFooter>
              <TableRow>
                <TableCell colSpan={3}>{t("common.total")}</TableCell>
                <TableCell className="text-end font-semibold tabular-nums"><Amount usd={total} /></TableCell>
                <TableCell />
              </TableRow>
            </TableFooter>
          )}
        </Table>
      </div>

      <ExpenseDialog editor={editor} />
    </div>
  )
}
