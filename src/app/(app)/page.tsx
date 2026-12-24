import { ArrowLeftRight, BarChart3, Banknote, Building2, CalendarCheck, FileText, HandCoins, Package, Plus, Receipt, Settings2, ShoppingCart, Truck, Users, UserSquare2, Wallet } from "lucide-react"
import Link from "@/components/app-nav"
import { GREEN, HomeSection, RED, type HomeGroup } from "@/components/home-section"
import { getT } from "@/i18n/server"
import { getSession } from "@/lib/auth"

const GROUPS: HomeGroup[] = [
  {
    title: "home.group.finance",
    color: "finance",
    tiles: [
      { href: "/invoices", label: "nav.invoices", icon: FileText, buttons: [{ href: "/invoices/new", label: "invoices.new", icon: Plus }] },
      { href: "/purchases", label: "nav.purchases", icon: ShoppingCart, buttons: [{ href: "/purchases/new", label: "purchases.new", icon: Plus }] },
      // Cash in from a customer (green), cash out to a supplier (red)
      {
        href: "/receipts",
        label: "nav.receipts",
        icon: ArrowLeftRight,
        buttons: [
          { href: "/receipts/new?kind=in", label: "receipts.newIn", icon: Banknote, tone: GREEN },
          { href: "/receipts/new?kind=out", label: "receipts.newOut", icon: Banknote, tone: RED },
        ],
      },
      { href: "/expenses", label: "nav.expenses", icon: Receipt },
      { href: "/debts", label: "nav.debts", icon: HandCoins },
      { href: "/reports", label: "nav.reports", icon: BarChart3 },
    ],
  },
  {
    title: "home.group.contacts",
    color: "contacts",
    tiles: [
      { href: "/customers", label: "nav.customers", icon: Users },
      { href: "/suppliers", label: "nav.suppliers", icon: Truck },
    ],
  },
  {
    title: "home.group.assets",
    color: "assets",
    tiles: [
      { href: "/wallet", label: "wallet.title", icon: Wallet },
      { href: "/inventory?tab=capital", label: "inventory.kind.capital", icon: Banknote },
      { href: "/inventory?tab=stock", label: "inventory.kind.stock", icon: Package },
      { href: "/inventory?tab=asset", label: "inventory.kind.asset", icon: Building2 },
    ],
  },
  {
    title: "home.group.hr",
    color: "hr",
    tiles: [
      { href: "/hr", label: "hr.employees", icon: UserSquare2 },
      { href: "/hr/payroll", label: "hr.payroll", icon: CalendarCheck },
    ],
  },
]

// The Admin tile at the bottom of the page (hidden for now)
const SHOW_ADMIN_TILE = false

/** The homepage: every section as a tile, grouped in columns. */
export default async function HomePage() {
  const [t, me] = await Promise.all([getT(), getSession()])
  return (
    <div className="mx-auto grid max-w-6xl gap-6 p-4 sm:grid-cols-2 md:p-8 lg:grid-cols-4">
      {GROUPS.map((g) => (
        <HomeSection key={g.title} group={g} t={t} />
      ))}
      {/* Admin, at the bottom: expense categories (and accounts) */}
      {/* Hidden for now: set SHOW_ADMIN_TILE to show it again */}
      {SHOW_ADMIN_TILE && (me?.admin || me?.userId === "demo") && (
        <Link prefetch={false} href="/admin" className="glow-tile flex items-center gap-3 rounded-xl border border-s-4 border-s-slate-500 bg-card p-3 shadow-xs [--glow:var(--color-slate-400)] sm:col-span-2 lg:col-span-4">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-700 dark:bg-slate-500/20 dark:text-slate-300">
            <Settings2 className="size-4" />
          </span>
          <span className="text-sm font-medium">{t("admin.title")}</span>
        </Link>
      )}
    </div>
  )
}
