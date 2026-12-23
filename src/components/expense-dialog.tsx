"use client"

import { useState } from "react"
import { Input } from "@/components/ui/input"
import { useI18n } from "@/i18n/provider"
import { saveExpense } from "@/lib/actions/records"
import { today } from "@/lib/dates"
import type { AmountCurrency, ExpenseCategory } from "@/lib/data/types"
import { useCategories } from "./categories-provider"
import { CategoryPicker } from "./category-picker"
import { saveCategory } from "@/lib/actions/categories"
import { useRouter } from "@/components/app-nav"
import { num } from "@/lib/money"
import { DateInput } from "./date-input"
import { Field } from "./form-bits"
import { FormDialog, useEditor } from "./form-dialog"
import { MoneyInput } from "./money-input"
import { useRate } from "./rate-provider"
import { useAction } from "./use-action"

// currency / rate: what the amount was typed in, and the rate then
export const blankExpense = () => ({ date: today(), category: "other" as ExpenseCategory, description: "", amount_usd: "", recurring: false, currency: "usd" as AmountCurrency, rate_per_100: null as number | null })
export type ExpenseEditor = ReturnType<typeof useEditor<ReturnType<typeof blankExpense>>>
export const useExpenseEditor = () => useEditor(blankExpense)

/** The small Add / Edit expense sheet (Expenses page, and "Bought for: Expenses" on a new purchase). */
export function ExpenseDialog({ editor, onSaved }: { editor: ExpenseEditor; onSaved?: () => void }) {
  const { t } = useI18n()
  const { pending, run } = useAction()
  const todayRate = useRate()
  const { form, set } = editor
  const { categories, label } = useCategories()
  const router = useRouter()
  // The category box: what's typed (null: the chosen category's name). A name not in the list is added on Save.
  const [typed, setTyped] = useState<string | null>(null)
  // Categories added here, by name, until the list refreshes
  const [added, setAdded] = useState<Record<string, string>>({})
  const nameOf = (key: string) => added[key] ?? label(key)
  const shown = typed ?? nameOf(form.category)
  // Its own pending state, so adding a category never holds up the Save button
  const adder = useAction()
  const addNow = (name: string) =>
    adder.run(() => saveCategory(null, name), {
      success: t("common.saved"),
      then: (r) => {
        setAdded((a) => ({ ...a, [r.key]: name }))
        set("category", r.key)
        setTyped(null)
        router.refresh()
      },
    })
  const save = async () => {
    const name = shown.trim()
    let category = form.category
    if (typed !== null && name) {
      const known = [...categories.map((c) => ({ key: c.key, name: label(c.key) })), ...Object.entries(added).map(([key, n]) => ({ key, name: n }))].find((c) => c.name.trim().toLowerCase() === name.toLowerCase())
      if (known) category = known.key
      else {
        const made = await saveCategory(null, name)
        if (!made.ok) return made
        category = made.key
        router.refresh()
      }
    }
    return saveExpense(editor.id, { ...form, category, amount_usd: num(form.amount_usd), rate_per_100: form.rate_per_100 || todayRate })
  }
  return (
    <FormDialog
      title={editor.id ? t("expenses.edit") : t("expenses.new")}
      open={editor.open}
      onOpenChange={(open) => (setTyped(null), editor.setOpen(open))}
      pending={pending}
      onSubmit={() =>
        run(save, {
          success: t("common.saved"),
          then: () => {
            setTyped(null)
            editor.setOpen(false)
            onSaved?.()
          },
        })
      }
    >
      <Field label={t("common.description")}>
        <Input value={form.description} onChange={(e) => set("description", e.target.value)} required autoFocus />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label={t("common.category")}>
          {/* Pick from the list, or type a new name: it's added when the expense is saved */}
          <CategoryPicker value={shown} options={[...categories.map((c) => label(c.key)), ...Object.values(added).filter((n) => !categories.some((c) => label(c.key) === n))]} onChange={setTyped} onAdd={addNow} adding={adder.pending} />
        </Field>
        <Field label={t("common.amount")}>
          <MoneyInput value={form.amount_usd} onChange={(e) => set("amount_usd", e.target.value)} currency={form.currency} onCurrencyChange={(c) => set("currency", c)} rate={form.rate_per_100} onRate={(r) => set("rate_per_100", r)} required />
        </Field>
      </div>
      <Field label={t("common.date")}>
        <DateInput value={form.date} onChange={(e) => set("date", e.target.value)} required />
      </Field>
    </FormDialog>
  )
}
