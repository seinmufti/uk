import { DocsLayout } from "@/components/docs-layout"

export default function RedefinedInvoicesLayout({ children }: LayoutProps<"/redefined/invoices">) {
  return (
    <DocsLayout kind="sale" plural>
      {children}
    </DocsLayout>
  )
}
