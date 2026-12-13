"use client"

import { ReactNode } from "react"
import { cn } from "@/lib/utils"
import { Roll } from "@/v2/ui/roll"

export const pct = (n?: number) => (n === undefined || Number.isNaN(n) ? "-" : `${n < 0 ? "−" : ""}${Math.abs(n).toFixed(2)}%`)

/** "$1,234.56", cents dropped from $10,000. "-" while unknown, minus sign before the dollar. */
export const usd = (n?: number) => {
  if (n === undefined || Number.isNaN(n)) return "-"
  const decimals = Math.abs(n) >= 10_000 ? 0 : 2
  const text = Math.abs(n).toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals })
  return `${n < 0 && Number(Math.abs(n).toFixed(decimals)) > 0 ? "−" : ""}$${text}`
}

export const amount = (n: number) => n.toLocaleString("en-US", { maximumFractionDigits: Math.abs(n) >= 1_000 ? 0 : 2 })

/** One number of the strip on top of the page, same reading as the Claim and Yields pages. */
export function Stat({ label, value, sub, hero, loading }: { label: ReactNode; value: string; sub?: ReactNode; hero?: boolean; loading?: boolean }) {
  return (
    <div className={hero ? "min-w-[200px] flex-[1.6] pr-4 xl:pr-8" : "min-w-[120px] flex-1 border-l border-divider px-4 xl:px-6"}>
      <div className="text-xs text-ink-3">{label}</div>
      <div
        className={cn(
          "mt-1 whitespace-nowrap tabular-nums tracking-[-0.02em]",
          hero ? "text-[48px] font-light leading-[1.05]" : "text-[24px] font-medium",
          loading && "animate-pulse text-ink-3"
        )}
      >
        <Roll value={loading ? "-" : value} />
      </div>
      {sub && <div className="mt-1.5 text-xs text-ink-2">{sub}</div>}
    </div>
  )
}

/** Table cell on the 2-line grid of the V2 tables. */
export function Two({ top, sub, className }: { top: ReactNode; sub?: ReactNode; className?: string }) {
  return (
    <span className={cn("min-w-0", className)}>
      <span className="block truncate text-[15px] tabular-nums leading-5">{top}</span>
      {sub && <span className="mt-1 block truncate text-xs tabular-nums leading-4 text-ink-3">{sub}</span>}
    </span>
  )
}

/** What a tab shows when it has no row: nothing yet, a failure, or a visitor without wallet. */
export function Message({ title, text, children }: { title: string; text: string; children?: ReactNode }) {
  return (
    <div className="px-4 py-14 text-center">
      <div className="text-[15px] font-semibold">{title}</div>
      <p className="mx-auto mt-1 max-w-[420px] text-[13px] text-ink-2">{text}</p>
      {children && <div className="mt-4 flex justify-center gap-2">{children}</div>}
    </div>
  )
}

export const primaryClass =
  "inline-flex h-9 items-center rounded-[9px] bg-action-fill px-4 text-[13px] font-semibold text-on-fill transition-colors hover:bg-action-fill-hover"
export const secondaryClass =
  "inline-flex h-9 items-center gap-1.5 rounded-[9px] bg-white/[0.07] px-4 text-[13px] font-semibold text-white transition-colors hover:bg-white/10"

export function Skeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="space-y-2 p-4" aria-busy="true" aria-label="Loading">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="v2-shimmer h-12 rounded-lg" />
      ))}
    </div>
  )
}
