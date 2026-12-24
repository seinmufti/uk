import { PayrollView } from "@/components/hr-views"
import { getPayrollMonth, listEmployees } from "@/lib/data/hr"

/** Payroll, where employees are added and edited too (click a name) */
export default async function RedefinedPayrollPage({ searchParams }: PageProps<"/redefined/hr/payroll">) {
  const [month, employees] = await Promise.all([getPayrollMonth((await searchParams).month), listEmployees()])
  return <PayrollView {...month} employees={employees} />
}
