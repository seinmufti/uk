"use client"

import { Plus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { useI18n } from "@/i18n/provider"
import { saveInventoryItem } from "@/lib/actions/records"
import { today } from "@/lib/dates"
import type { AmountCurrency, InventoryKind } from "@/lib/data/types"
import { num } from "@/lib/money"
import { DateInput } from "./date-input"
import { Field } from "./form-bits"
import { FormDialog, useEditor } from "./form-dialog"
import { MoneyInput } from "./money-input"
import { NumberInput } from "./number-input"
import { useRate } from "./rate-provider"
import { useAction } from "./use-action"

// currency / rate: what the value was typed in, and the rate then
const blank = () => ({ kind: "stock" as InventoryKind, name: "", qty: "1", value_usd: "", date: today(), notes: "", currency: "usd" as AmountCurrency, rate_per_100: null as number | null })
export const useInventoryEditor = () => useEditor(blank)

/** Add / edit capital, stock or an asset. capital: worded for money put in, with no quantity. */
export function InventoryDialog({ editor, capital }: { editor: ReturnType<typeof useInventoryEditor>; capital?: boolean }) {
  const { t } = useI18n()
  const { pending, run } = useAction()
  const { form, set } = editor
  const todayRate = useRate()
  return (
    <FormDialog
      title={capital ? t(editor.id ? "inventory.kindOne.capital" : "inventory.newCapital") : editor.id ? t("inventory.edit") : t("inventory.new")}
      open={editor.open}
      onOpenChange={editor.setOpen}
      pending={pending}
      onSubmit={() =>
        run(() => saveInventoryItem(editor.id, { ...form, qty: num(form.qty), value_usd: num(form.value_usd), rate_per_100: form.rate_per_100 || todayRate, notes: form.notes || null }), {
          success: t("common.saved"),
          then: () => editor.setOpen(false),
        })
      }
    >
      {/* The type is the tab it was added from (Assets / Stock / Capital) */}
      <Field label={t("common.name")}>
        <Input value={form.name} onChange={(e) => set("name", e.target.value)} required autoFocus />
      </Field>
      <div className={capital ? "grid" : "grid grid-cols-2 gap-3"}>
        {!capital && (
          <Field label={t("common.qty")}>
            <NumberInput  step="any" min="0" value={form.qty} onChange={(e) => set("qty", e.target.value)} />
          </Field>
        )}
        <Field label={t(capital ? "common.amount" : "inventory.value")}>
          <MoneyInput value={form.value_usd} onChange={(e) => set("value_usd", e.target.value)} currency={form.currency} onCurrencyChange={(c) => set("currency", c)} rate={form.rate_per_100} onRate={(r) => set("rate_per_100", r)} required />
        </Field>
      </div>
      <Field label={t("common.date")}>
        <DateInput value={form.date} onChange={(e) => set("date", e.target.value)} required />
      </Field>
      <Field label={t("common.notes")}>
        <Textarea value={form.notes} onChange={(e) => set("notes", e.target.value)} rows={2} />
      </Field>
    </FormDialog>
  )
}

/** "Add capital", with its form (Wallet) */
export function AddCapital() {
  const { t } = useI18n()
  const editor = useInventoryEditor()
  return (
    <>
      <Button onClick={() => editor.openNew({ kind: "capital" })}>
        <Plus /> {t("inventory.newCapital")}
      </Button>
      <InventoryDialog editor={editor} capital />
    </>
  )
}
