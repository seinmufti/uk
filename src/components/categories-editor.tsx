"use client"

import { ArrowDown, ArrowUp, Check, Plus, Trash2 } from "lucide-react"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useI18n } from "@/i18n/provider"
import { deleteCategory, moveCategory, saveCategory } from "@/lib/actions/categories"
import { useCategories } from "./categories-provider"
import { useAction } from "./use-action"

/** Admin: the expense categories. Rename (empty = the built-in name), reorder, add, remove unused ones. */
export function CategoriesEditor() {
  const { t } = useI18n()
  const { categories, label } = useCategories()
  const { pending, run } = useAction()
  const [names, setNames] = useState<Record<string, string>>({})
  const [adding, setAdding] = useState("")

  return (
    <section className="grid gap-3 rounded-lg border p-4">
      <h2 className="font-medium">{t("admin.categories")}</h2>
      <div className="grid gap-2">
        {categories.map((c, i) => {
          const value = names[c.key] ?? label(c.key)
          const changed = value.trim() !== label(c.key)
          return (
            <form
              key={c.key}
              className="flex items-center gap-2"
              onSubmit={(e) => {
                e.preventDefault()
                if (changed) run(() => saveCategory(c.key, value), { success: t("common.saved"), then: () => setNames((n) => Object.fromEntries(Object.entries(n).filter(([k]) => k !== c.key))) })
              }}
            >
              <Input value={value} onChange={(e) => setNames({ ...names, [c.key]: e.target.value })} className="min-w-0 flex-1" aria-label={t("common.name")} />
              <Button type="submit" variant="outline" size="icon" disabled={pending || !changed} aria-label={t("common.save")}>
                <Check />
              </Button>
              <Button type="button" variant="ghost" size="icon" disabled={pending || i === 0} onClick={() => run(() => moveCategory(c.key, -1))} aria-label="↑">
                <ArrowUp />
              </Button>
              <Button type="button" variant="ghost" size="icon" disabled={pending || i === categories.length - 1} onClick={() => run(() => moveCategory(c.key, 1))} aria-label="↓">
                <ArrowDown />
              </Button>
              <Button type="button" variant="ghost" size="icon" disabled={pending || c.key === "salaries"} onClick={() => run(() => deleteCategory(c.key), { success: t("common.saved") })} aria-label={t("common.delete")}>
                <Trash2 />
              </Button>
            </form>
          )
        })}
      </div>
      <form
        className="flex items-center gap-2 border-t pt-3"
        onSubmit={(e) => {
          e.preventDefault()
          if (adding.trim()) run(() => saveCategory(null, adding), { success: t("common.saved"), then: () => setAdding("") })
        }}
      >
        <Input value={adding} onChange={(e) => setAdding(e.target.value)} placeholder={t("admin.newCategory")} className="min-w-0 flex-1" />
        <Button type="submit" disabled={pending || !adding.trim()}>
          <Plus /> {t("common.add")}
        </Button>
      </form>
    </section>
  )
}
