import { EmployeesView } from "@/components/hr-views"
import { listEmployees } from "@/lib/data/hr"

/** Employees, each with an on / off switch. ?highlight=<id>: coming from a name in Payroll */
export default async function RedefinedEmployeesPage({ searchParams }: PageProps<"/redefined/hr">) {
  const { highlight } = await searchParams
  return <EmployeesView onOff employees={await listEmployees()} highlight={typeof highlight === "string" ? highlight : undefined} />
}
