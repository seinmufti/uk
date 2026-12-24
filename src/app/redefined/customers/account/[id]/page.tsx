import { AccountDetail } from "@/components/account-pages"

export default async function OneCustomerAccountPage({ params }: PageProps<"/redefined/customers/account/[id]">) {
  return <AccountDetail table="customers" id={(await params).id} />
}
