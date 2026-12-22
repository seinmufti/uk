"use client"

import { createContext, useContext } from "react"
import { useI18n } from "@/i18n/provider"

export type CategoryItem = { key: string; name: string | null }

const CategoriesContext = createContext<CategoryItem[]>([])

/** The expense categories (edited in Admin) for every page. */
export function CategoriesProvider({ categories, children }: { categories: CategoryItem[]; children: React.ReactNode }) {
  return <CategoriesContext.Provider value={categories}>{children}</CategoriesContext.Provider>
}

/** The categories, and a category's name: its own, or the built-in one in the app's language */
export function useCategories() {
  const categories = useContext(CategoriesContext)
  const { t } = useI18n()
  const label = (key: string) => categories.find((c) => c.key === key)?.name || t.dynamic(`expenses.categories.${key}`, key)
  return { categories, label }
}
