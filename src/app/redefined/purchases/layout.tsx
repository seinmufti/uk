import { DocsLayout } from "@/components/docs-layout"

export default function RedefinedPurchasesLayout({ children }: LayoutProps<"/redefined/purchases">) {
  return (
    <DocsLayout kind="purchase" plural>
      {children}
    </DocsLayout>
  )
}
