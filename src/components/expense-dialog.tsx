"use client"

import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useI18n } from "@/i18n/provider"
import { saveExpense } from "@/lib/actions/records"
import { today } from "@/lib/dates"
import { EXPENSE_CATEGORIES, type AmountCurrency, type ExpenseCategory } from "@/lib/data/types"
import { num } from "@/lib/money"
import { DateInput } from "./date-input"
import { Field, NativeSelect } from "./form-bits"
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
  return (
    <FormDialog
      title={editor.id ? t("expenses.edit") : t("expenses.new")}
      open={editor.open}
      onOpenChange={editor.setOpen}
      pending={pending}
      onSubmit={() =>
        run(() => saveExpense(editor.id, { ...form, amount_usd: num(form.amount_usd), rate_per_100: form.rate_per_100 || todayRate }), {
          success: t("common.saved"),
          then: () => {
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
          <NativeSelect value={form.category} onChange={(e) => set("category", e.target.value as ExpenseCategory)}>
            {EXPENSE_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {t(`expenses.categories.${c}`)}
              </option>
            ))}
          </NativeSelect>
        </Field>
        <Field label={t("common.amount")}>
          <MoneyInput value={form.amount_usd} onChange={(e) => set("amount_usd", e.target.value)} currency={form.currency} onCurrencyChange={(c) => set("currency", c)} rate={form.rate_per_100} onRate={(r) => set("rate_per_100", r)} required />
        </Field>
      </div>
      <Field label={t("common.date")}>
        <DateInput value={form.date} onChange={(e) => set("date", e.target.value)} required />
      </Field>
      <Label className="flex items-center gap-2 font-normal">
        <Checkbox checked={form.recurring} onCheckedChange={(v) => set("recurring", !!v)} />
        {t("expenses.recurring")}
      </Label>
    </FormDialog>
  )
}
