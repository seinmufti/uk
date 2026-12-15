"use client"

import { Printer } from "lucide-react"
import { useSyncExternalStore } from "react"
import { createPortal } from "react-dom"
import { Button } from "@/components/ui/button"
import type { Locale } from "@/i18n/locales"
import { useI18n } from "@/i18n/provider"

const noop = () => () => {}

/**
 * Print: opens the browser's print window at once, with the sheet in the app's language. A copy of that sheet
 * sits at the end of <body>, and printing shows only that copy (see .print-root in globals.css).
 */
export function PrintDialog({ sheets, style }: { sheets: Record<Locale, React.ReactNode>; /** CSS variables for the sheet (its colour) */ style?: React.CSSProperties }) {
  const { t, locale } = useI18n()
  // Only in the browser (the print copy is never part of the server's page)
  const mounted = useSyncExternalStore(noop, () => true, () => false)

  return (
    <>
      <Button variant="outline" onClick={() => window.print()}>
        <Printer /> {t("common.print")}
      </Button>
      {mounted &&
        createPortal(
          // The empty header and footer rows repeat on every printed page: a 12mm top and bottom margin
          <div className="print-root hidden print:block">
            <table className="w-full border-collapse">
              <thead>
                <tr>
                  <td className="h-[12mm] p-0" />
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="p-0" style={style}>
                    {sheets[locale]}
                  </td>
                </tr>
              </tbody>
              <tfoot>
                <tr>
                  <td className="h-[12mm] p-0" />
                </tr>
              </tfoot>
            </table>
          </div>,
          document.body,
        )}
    </>
  )
}
