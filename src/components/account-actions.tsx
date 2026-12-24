"use client"

import { Pencil } from "lucide-react"
import { useState } from "react"
import { Button, buttonVariants } from "@/components/ui/button"
import { useI18n } from "@/i18n/provider"
import type { Party } from "@/lib/data/types"
import { whatsappNumber } from "@/lib/sheet-images"
import { cn } from "@/lib/utils"
import { PartyDialog } from "./party-dialog"
import { WhatsAppIcon } from "./whatsapp-button"

/** An account's buttons: open their WhatsApp chat, and edit their details */
export function AccountActions({ table, party }: { table: "customers" | "suppliers"; party: Party }) {
  const { t } = useI18n()
  const [open, setOpen] = useState(false)
  const number = whatsappNumber(party.phone)
  return (
    <div className="flex gap-2">
      {number && (
        <a href={`https://wa.me/${number}`} target="_blank" rel="noopener noreferrer" className={cn(buttonVariants({ variant: "outline" }), "text-emerald-700 dark:text-emerald-400")}>
          <WhatsAppIcon /> WhatsApp
        </a>
      )}
      <Button variant="outline" onClick={() => setOpen(true)}>
        <Pencil /> {t("common.edit")}
      </Button>
      <PartyDialog table={table} open={open} onOpenChange={setOpen} party={party} />
    </div>
  )
}
