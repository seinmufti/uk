"use client"

import NextLink from "next/link"
import { usePathname as useNextPathname, useRouter as useNextRouter } from "next/navigation"
import { useMemo } from "react"
import { inRedefined, officialPath, REDEFINED } from "@/lib/redefined"

// Links and navigation for components shared by the official app and the redesign. Components always write the
// official path ("/invoices"); on a /redefined page it leads to the same page there. Use these, not next/link.

const to = (redefined: boolean, href: string) => (redefined && href.startsWith("/") && !inRedefined(href) ? (href === "/" ? REDEFINED : REDEFINED + href) : href)

export default function Link({ href, ...props }: Omit<React.ComponentProps<typeof NextLink>, "href"> & { href: string }) {
  return <NextLink href={to(inRedefined(useNextPathname()), href)} {...props} />
}

export function useRouter() {
  const router = useNextRouter()
  const redefined = inRedefined(useNextPathname())
  return useMemo<typeof router>(
    () => ({
      ...router,
      push: (href, options) => router.push(to(redefined, href), options),
      replace: (href, options) => router.replace(to(redefined, href), options),
      prefetch: (href, options) => router.prefetch(to(redefined, href), options),
    }),
    [router, redefined],
  )
}

/** The official path of the current page, in either app */
export const usePathname = () => officialPath(useNextPathname())

/** Whether this is a page of the redesign, for the few shared components that differ there */
export const useInRedefined = () => inRedefined(useNextPathname())
