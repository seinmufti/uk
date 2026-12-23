"use client"

import { Check, FileCheck2, Undo2 } from "lucide-react"
import { useRouter } from "@/components/app-nav"
import { Button } from "@/components/ui/button"
import { useI18n } from "@/i18n/provider"
import { deleteInvoice, makePaymentInvoice, setInvoiceStatus } from "@/lib/actions/invoices"
import type { DocType } from "@/lib/data/types"
import { DeleteButton } from "./delete-button"
import { useAction } from "./use-action"

/** Mark paid / unpaid and Delete; a quotation instead gets a button that makes it a payment invoice. */
export function InvoiceActions({ id, status, docType = "payment" }: { id: string; status: "paid" | "unpaid"; docType?: DocType }) {
  const { t } = useI18n()
  const router = useRouter()
  const { pending, run } = useAction()
  return (
    <>
      {docType === "quotation" ? (
        <Button disabled={pending} onClick={() => run(() => makePaymentInvoice(id), { success: t("common.saved") })}>
          <FileCheck2 /> {t("invoices.makePayment")}
        </Button>
      ) : (
        <Button variant="outline" disabled={pending} onClick={() => run(() => setInvoiceStatus(id, status === "paid" ? "unpaid" : "paid"))}>
          {status === "paid" ? <Undo2 /> : <Check />}
          {t(status === "paid" ? "invoices.markUnpaid" : "invoices.markPaid")}
        </Button>
      )}
      <DeleteButton action={() => deleteInvoice(id)} then={() => router.push("/invoices")} />
    </>
  )
}
