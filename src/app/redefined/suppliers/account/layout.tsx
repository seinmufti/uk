import { AccountsLayout } from "@/components/account-pages"

/** Supplier Accounts (Home → Contacts). The suppliers themselves are listed in Tables → Suppliers. */
export default function SuppliersAccountLayout({ children }: LayoutProps<"/redefined/suppliers/account">) {
  return <AccountsLayout table="suppliers">{children}</AccountsLayout>
}
