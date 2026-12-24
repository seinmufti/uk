import type { FileText } from "lucide-react"
import Link from "@/components/app-nav"
import type { MessageKey } from "@/i18n/types"
import type { Translate } from "@/i18n/translate"
import { featureOf, isEnabled } from "@/lib/features"
import { cn } from "@/lib/utils"

/** Small buttons on the tile's end side, e.g. + for a new invoice; tone is the button's colour (the column's when left out) */
type Shortcut = { href: string; label: MessageKey; icon: typeof FileText; tone?: string }
export type Tile = { href: string; label: MessageKey; icon: typeof FileText; buttons?: Shortcut[] }

export const GREEN = "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300"
export const RED = "bg-red-100 text-red-600 dark:bg-red-500/20 dark:text-red-300"

/** One colour per column: tile stripe, icon and column title. */
const COLORS = {
  finance: { title: "text-amber-600 dark:text-amber-400", tile: "border-s-amber-500 [--glow:var(--color-amber-400)]", icon: "bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300" },
  contacts: { title: "text-sky-600 dark:text-sky-400", tile: "border-s-sky-500 [--glow:var(--color-sky-400)]", icon: "bg-sky-100 text-sky-700 dark:bg-sky-500/20 dark:text-sky-300" },
  assets: { title: "text-emerald-600 dark:text-emerald-400", tile: "border-s-emerald-500 [--glow:var(--color-emerald-400)]", icon: "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300" },
  hr: { title: "text-violet-600 dark:text-violet-400", tile: "border-s-violet-500 [--glow:var(--color-violet-400)]", icon: "bg-violet-100 text-violet-700 dark:bg-violet-500/20 dark:text-violet-300" },
  tables: { title: "text-slate-600 dark:text-slate-400", tile: "border-s-slate-500 [--glow:var(--color-slate-400)]", icon: "bg-slate-100 text-slate-700 dark:bg-slate-500/20 dark:text-slate-300" },
}

export type HomeGroup = { title: MessageKey; color: keyof typeof COLORS; tiles: Tile[] }

/** A group's tiles for the sections this deployment has; nothing when it has none of them. row: three side by side, under a centred title. */
export function HomeSection({ group, t, row = false }: { group: HomeGroup; t: Translate; row?: boolean }) {
  const g = { ...group, tiles: group.tiles.filter((tile) => { const f = featureOf(tile.href.split("?")[0]); return !f || isEnabled(f) }) }
  if (g.tiles.length === 0) return null
  return (
    <section className={cn("grid min-w-0 content-start gap-2", row && "sm:grid-cols-3 sm:gap-x-6")}>
      <h2 className={cn("px-1 text-xs font-semibold tracking-wide uppercase", row && "text-center sm:col-span-full", COLORS[g.color].title)}>{t(g.title)}</h2>
      {g.tiles.map(({ href, label, icon: Icon, buttons = [] }) => (
        <div key={href} className="relative">
          <Link
            prefetch={false}
            href={href}
            className={cn("group flex min-w-0 items-center gap-3 glow-tile rounded-xl border border-s-4 bg-card p-3 shadow-xs", buttons.length === 1 && "pe-14", buttons.length > 1 && "pe-24", COLORS[g.color].tile)}
          >
            <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-lg", COLORS[g.color].icon)}>
              <Icon className="size-4" />
            </span>
            <span className="min-w-0 text-sm font-medium">{t(label)}</span>
          </Link>
          {buttons.length > 0 && (
            <div className="absolute end-3 top-1/2 flex -translate-y-1/2 gap-2">
              {buttons.map((b) => (
                <Link
                  key={b.href}
                  prefetch={false}
                  href={b.href}
                  title={t(b.label)}
                  aria-label={t(b.label)}
                  className={cn("flex size-9 items-center justify-center rounded-lg transition-shadow hover:ring-2 hover:ring-current", b.tone ?? COLORS[g.color].icon)}
                >
                  <b.icon className="size-4" />
                </Link>
              ))}
            </div>
          )}
        </div>
      ))}
    </section>
  )
}
