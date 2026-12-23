"use client"

import { useRouter } from "@/components/app-nav"
import { deletePurchase } from "@/lib/actions/purchases"
import { DeleteButton } from "./delete-button"

/** A purchase's Delete (its stock goes with it). Its lines are in Stock as soon as it's saved. */
export function PurchaseActions({ id }: { id: string }) {
  const router = useRouter()
  return <DeleteButton action={() => deletePurchase(id)} then={() => router.push("/purchases")} />
}
