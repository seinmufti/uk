import { AccountsLayout } from "@/components/account-pages"

/** Customer Accounts (Home → Contacts). The customers themselves are listed in Tables → Customers. */
export default function CustomersAccountLayout({ children }: LayoutProps<"/redefined/customers/account">) {
  return <AccountsLayout table="customers">{children}</AccountsLayout>
}
