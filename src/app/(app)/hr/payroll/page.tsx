import { PayrollView } from "@/components/hr-views"
import { getPayrollMonth } from "@/lib/data/hr"

export default async function PayrollPage({ searchParams }: PageProps<"/hr/payroll">) {
  return <PayrollView {...await getPayrollMonth((await searchParams).month)} />
}
