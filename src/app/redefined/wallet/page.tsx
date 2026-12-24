import { AddCapital } from "@/components/inventory-dialog"
import { WalletView } from "@/components/wallet-view"

/** The wallet, where capital can be put in too */
export default function RedefinedWalletPage() {
  return <WalletView actions={<AddCapital />} />
}
