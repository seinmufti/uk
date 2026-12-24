import "server-only"
import { periodRange, today } from "@/lib/dates"
import { db, must } from "@/lib/db"
import { num } from "@/lib/money"
import type { Absence, Employee, Leave, PayrollRow } from "./types"

const toEmployee = (r: Record<string, unknown>) => ({ ...r, base_salary_usd: num(r.base_salary_usd), salary_rate: r.salary_rate == null ? null : num(r.salary_rate) }) as Employee

export async function listEmployees(): Promise<Employee[]> {
  return must(await db().from("employees").select("*").order("active", { ascending: false }).order("name")).map(toEmployee)
}

export async function getEmployee(id: string): Promise<{ employee: Employee; leaves: Leave[]; absences: Absence[] } | null> {
  const { data } = await db().from("employees").select("*").eq("id", id).maybeSingle()
  if (!data) return null
  const [leaves, absences] = await Promise.all([
    db().from("leaves").select("*").eq("employee_id", id).order("from_date", { ascending: false }),
    db().from("absences").select("*").eq("employee_id", id).order("date", { ascending: false }),
  ])
  return {
    employee: toEmployee(data),
    leaves: must(leaves),
    absences: must(absences).map((a) => ({ ...a, days: num(a.days) })),
  }
}

/** The Payroll page's month ("YYYY-MM", this month when left out): its rows, and how many are missing or out of date */
export async function getPayrollMonth(param: unknown): Promise<{ month: string; rows: PayrollRow[]; missing: number }> {
  const month = `${typeof param === "string" && /^\d{4}-\d{2}$/.test(param) ? param : today().slice(0, 7)}-01`
  const [rows, active] = await Promise.all([
    listPayroll(month),
    // Everyone who works here this month (the same people the month's rows are made for)
    db().from("employees").select("id, active, start_date, salary_currency, salary_rate"),
  ])
  const { to } = periodRange("monthly", month)
  const employees = must(active)
  const missing = employees.filter((e) => e.active && e.start_date <= to && !rows.some((r) => r.employee_id === e.id)).length
  // An unpaid row made before its employee's salary changed currency (or rate) is brought up to date too
  const stale = rows.filter((r) => {
    const e = employees.find((x) => x.id === r.employee_id)
    return !r.paid_at && e && (r.currency !== e.salary_currency || Number(r.rate_per_100 ?? 0) !== Number(e.salary_rate ?? 0))
  }).length
  return { month, rows, missing: missing + stale }
}

export async function listPayroll(month: string): Promise<PayrollRow[]> {
  const rows = must(await db().from("payroll").select("*, employees(name, start_date), payroll_items(id, kind, amount_usd, reason, currency, rate_per_100, created_at)").eq("month", month)) as (Record<string, unknown> & { employees: { name: string; start_date: string | null } | null; payroll_items: { id: string; kind: "bonus" | "deduction"; amount_usd: string; reason: string | null; currency: "usd" | "iqd" | null; rate_per_100: string | null; created_at: string }[] })[]
  return rows
    .map(({ employees, payroll_items, ...r }) => ({
      ...(r as unknown as PayrollRow),
      employee_name: employees?.name ?? "—",
      hired: employees?.start_date ?? null,
      base_usd: num(r.base_usd),
      deductions_usd: num(r.deductions_usd),
      bonuses_usd: num(r.bonuses_usd),
      paid_usd: r.paid_usd == null ? null : num(r.paid_usd),
      paid_iqd: r.paid_iqd == null ? null : num(r.paid_iqd),
      rate_per_100: r.rate_per_100 == null ? null : num(r.rate_per_100),
      items: [...payroll_items].sort((a, b) => a.created_at.localeCompare(b.created_at)).map((i) => ({ id: i.id, kind: i.kind, amount_usd: num(i.amount_usd), reason: i.reason, currency: i.currency ?? "usd", rate_per_100: i.rate_per_100 == null ? null : num(i.rate_per_100) })),
    }))
    .sort((a, b) => a.employee_name.localeCompare(b.employee_name))
}
