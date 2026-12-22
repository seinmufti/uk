"use client"

import { Check, Plus } from "lucide-react"
import { useState } from "react"
import { Input } from "@/components/ui/input"
import { useI18n } from "@/i18n/provider"
import { cn } from "@/lib/utils"

/**
 * The expense category box: type to filter the list under it (scrolls when long) and click one, or type a new
 * name. The text goes back as typed; the dialog adds a new name when the expense is saved.
 */
export function CategoryPicker({ value, options, onChange, onAdd, adding }: { value: string; options: string[]; onChange: (text: string) => void; /** Adds the typed name as a category, there and then */ onAdd: (name: string) => void; adding?: boolean }) {
  const { t } = useI18n()
  const [open, setOpen] = useState(false)
  // Filter by what's typed, but show the whole list while the box still holds a chosen name
  const [filtering, setFiltering] = useState(false)
  const q = value.trim().toLowerCase()
  const shown = filtering && q ? options.filter((o) => o.toLowerCase().includes(q)) : options
  const isNew = !!q && !options.some((o) => o.trim().toLowerCase() === q)

  return (
    <div className="relative self-start">
      <Input
        value={value}
        onChange={(e) => (onChange(e.target.value), setFiltering(true), setOpen(true))}
        onFocus={(e) => (e.target.select(), setFiltering(false), setOpen(true))}
        onBlur={() => setOpen(false)}
        onKeyDown={(e) => {
          if (e.key === "Escape" && open) {
            e.stopPropagation()
            setOpen(false)
          }
          // Enter on a new name adds it (not the whole form)
          if (e.key === "Enter" && isNew) {
            e.preventDefault()
            onAdd(value.trim())
            setOpen(false)
          }
        }}
        role="combobox"
        aria-expanded={open}
        autoComplete="off"
        required
      />
      {open && (shown.length > 0 || isNew) && (
        // Right under the field; mousedown keeps the field focused while choosing
        <div role="listbox" className="absolute inset-x-0 top-full z-50 mt-1 max-h-48 overflow-y-auto rounded-lg border bg-popover p-1 text-sm shadow-md" onMouseDown={(e) => e.preventDefault()}>
          {shown.map((o) => (
            <button
              key={o}
              type="button"
              role="option"
              aria-selected={o === value}
              onClick={() => (onChange(o), setOpen(false))}
              className={cn("flex w-full items-center justify-between gap-2 rounded-md px-2 py-1.5 text-start hover:bg-muted", o === value && "font-medium")}
            >
              {o}
              {o === value && <Check className="size-3.5" />}
            </button>
          ))}
          {isNew && (
            // Adds it straight away (and picks it)
            <button
              type="button"
              disabled={adding}
              onClick={() => (onAdd(value.trim()), setOpen(false))}
              className="flex w-full min-w-0 items-center gap-2 rounded-md px-2 py-1.5 text-start text-primary hover:bg-muted disabled:opacity-50"
            >
              <Plus className="size-3.5 shrink-0" />
              <span className="truncate">{t("admin.addCategory", { name: value.trim() })}</span>
            </button>
          )}
        </div>
      )}
    </div>
  )
}
