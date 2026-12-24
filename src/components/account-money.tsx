import type { Money } from "@/lib/data/accounts"
import type { AmountCurrency } from "@/lib/data/types"
import { iqd, usd } from "@/lib/money"
import { cn } from "@/lib/utils"

export const OWED = "text-red-700 dark:text-red-400"

/** Dollars, and dinars on their own line when there are any */
export function MoneyLines({ money, className }: { money: Money; className?: string }) {
  return (
    <div className={cn("tabular-nums", className)}>
      {(money.usd > 0.005 || !money.iqd) && <bdi dir="ltr" className="block w-fit">{usd(money.usd)}</bdi>}
      {!!money.iqd && <bdi dir="ltr" className="block w-fit">{iqd(money.iqd)}</bdi>}
    </div>
  )
}

/** One amount, already in its own currency */
export const OneAmount = ({ amount, currency, className }: { amount: number; currency: AmountCurrency; className?: string }) => (
  <bdi dir="ltr" className={cn("tabular-nums", className)}>
    {currency === "iqd" ? iqd(amount) : usd(amount)}
  </bdi>
)
