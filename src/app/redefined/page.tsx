import { ArrowLeftRight, BarChart3, Banknote, Building2, CalendarCheck, FileText, HandCoins, History, Package, Plus, Receipt, ShoppingCart, Truck, Users, UserSquare2, Wallet } from "lucide-react"
import { GREEN, HomeSection, RED, type HomeGroup } from "@/components/home-section"
import { getT } from "@/i18n/server"

/** The home's columns */
const GROUPS: HomeGroup[] = [
  {
    title: "home.group.finance",
    color: "finance",
    tiles: [
      // The receipt button: cash in from a customer (green), cash out to a supplier (red)
      {
        href: "/invoices",
        label: "invoices.plural",
        icon: FileText,
        buttons: [
          { href: "/receipts/new?kind=in", label: "receipts.new", icon: Banknote, tone: GREEN },
          { href: "/invoices/new", label: "invoices.new", icon: Plus },
        ],
      },
      {
        href: "/purchases",
        label: "purchases.plural",
        icon: ShoppingCart,
        buttons: [
          { href: "/receipts/new?kind=out", label: "receipts.new", icon: Banknote, tone: RED },
          { href: "/purchases/new", label: "purchases.new", icon: Plus },
        ],
      },
      { href: "/expenses", label: "nav.expenses", icon: Receipt },
      { href: "/reports", label: "nav.reports", icon: BarChart3 },
    ],
  },
  {
    title: "home.group.contacts",
    color: "contacts",
    tiles: [
      { href: "/customers/account", label: "customers.account", icon: Users },
      { href: "/suppliers/account", label: "suppliers.account", icon: Truck },
    ],
  },
  {
    title: "home.group.assets",
    color: "assets",
    tiles: [
      { href: "/wallet", label: "wallet.title", icon: Wallet },
      { href: "/inventory?tab=stock", label: "inventory.kind.stock", icon: Package },
      { href: "/inventory?tab=asset", label: "inventory.kind.asset", icon: Building2 },
    ],
  },
  {
    title: "home.group.hr",
    color: "hr",
    // Employees are edited from here too: click a name
    tiles: [{ href: "/hr/payroll", label: "hr.payroll", icon: CalendarCheck }],
  },
]

/** Under the columns, in the middle: the plain lists everything else is made from */
const TABLES: HomeGroup = {
  title: "home.group.tables",
  color: "tables",
  tiles: [
    { href: "/customers", label: "nav.customers", icon: Users },
    { href: "/suppliers", label: "nav.suppliers", icon: Truck },
    { href: "/hr", label: "hr.employees", icon: UserSquare2 },
    { href: "/receipts", label: "nav.receipts", icon: ArrowLeftRight },
    { href: "/debts", label: "nav.debts", icon: HandCoins },
    { href: "/capital", label: "inventory.capitalHistory", icon: History },
  ],
}

/** The redesign's home: every section as a tile, grouped in columns, with Tables below them. */
export default async function RedefinedHomePage() {
  const t = await getT()
  return (
    <div className="mx-auto grid max-w-6xl gap-10 p-4 md:p-8">
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {GROUPS.map((g) => (
          <HomeSection key={g.title} group={g} t={t} />
        ))}
      </div>
      {/* Side by side, each as wide as a column */}
      <div className="mx-auto w-full lg:w-[calc(75%-0.375rem)]">
        <HomeSection group={TABLES} t={t} row />
      </div>
    </div>
  )
}
