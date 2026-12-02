import "server-only"
import { unstable_rethrow } from "next/navigation"
import { db, DB_READY } from "./db"
import { num } from "./money"

const SOURCE = "https://borsa-alam.com/get_prices.php"
let lastSaved = 0
const BROWSER = {
  "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  Accept: "application/json, text/plain, */*",
  "Accept-Language": "en-US,en;q=0.9,ar;q=0.8",
  Referer: "https://borsa-alam.com/",
}
// The last rate read, kept here for 5 minutes (Next's fetch cache kept serving an old copy, so it isn't used)
const FRESH_MS = 5 * 60 * 1000
let memo: { rate: number; at: number } | null = null

/**
 * Today's USD sell rate in IQD per 100 USD (e.g. 169350), from borsa-alam. Checked again every 5 minutes.
 * When the site can't be reached, the last rate we saw (kept in settings) is used; null if there's none.
 */
export async function getRate(): Promise<{ rate: number; live: boolean } | null> {
  if (memo && Date.now() - memo.at < FRESH_MS) return { rate: memo.rate, live: true }
  try {
    // Asked like a browser would: the site sits behind Cloudflare, which turns away plain server requests
    const res = await fetch(SOURCE, { cache: "no-store", signal: AbortSignal.timeout(6000), headers: BROWSER })
    if (!res.ok) throw new Error(`HTTP ${res.status} ${res.headers.get("cf-mitigated") ?? ""}`.trim())
    const rows = (await res.json()) as { id: number; sell_rate: string }[]
    const row = rows.find((r) => r.id === 1) ?? rows[0]
    // Written with thousands commas ("166,950")
    const rate = num(String(row?.sell_rate ?? "").replace(/,/g, ""))
    if (!rate) throw new Error("No rate")
    if (DB_READY && rate !== lastSaved) {
      // Remember it for when the site is down (only when it changed; no need to wait for this)
      lastSaved = rate
      void db().from("settings").update({ last_rate_per_100: rate }).eq("id", 1).then(() => {})
    }
    memo = { rate, at: Date.now() }
    return { rate, live: true }
  } catch (e) {
    // Next's own signals (e.g. "this page is dynamic") must go through, or the page is built with an old rate
    unstable_rethrow(e)
    console.warn("[rate] borsa-alam unreachable, using the saved rate:", e instanceof Error ? e.message : e)
    if (!DB_READY) return null
    const { data } = await db().from("settings").select("last_rate_per_100").eq("id", 1).single()
    const rate = num(data?.last_rate_per_100)
    return rate ? { rate, live: false } : null
  }
}
