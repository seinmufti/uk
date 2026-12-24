import { AccountDetail } from "@/components/account-pages"

export default async function OneSupplierAccountPage({ params }: PageProps<"/redefined/suppliers/account/[id]">) {
  return <AccountDetail table="suppliers" id={(await params).id} />
}
