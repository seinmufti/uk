/** The redesigned app: the same pages and data as the official one, under /redefined (see src/app/redefined). */
export const REDEFINED = "/redefined"

/** Whether a path inside the app belongs to the redesign */
export const inRedefined = (path: string) => path === REDEFINED || path.startsWith(`${REDEFINED}/`)

/** The official path a redesign path stands for ("/redefined/invoices" → "/invoices") */
export const officialPath = (path: string) => (inRedefined(path) ? path.slice(REDEFINED.length) || "/" : path)
