"use client"

import { SERIES } from "@/v2/theme/colors"

type Details = Record<string, number | undefined>

const COLORS = [SERIES.blue, SERIES.violet, SERIES.pink, SERIES.gold, SERIES.slate]
const label = (k: string) => (k === "APY" ? "Base" : k)

/**
 * Where a vAPR comes from, at a glance: one bar split by source (base yield, CRV, CVX…), widths in proportion,
 * with a small legend underneath. Pure display from the live currentAPRDetails; the full numbers sit in the hover.
 */
export function AprSplit({ details, className }: { details?: Details; className?: string }) {
  const parts = Object.entries(details ?? {})
    .map(([k, v]) => ({ k, v: Number(v ?? 0) }))
    .filter((p) => p.v >= 0.01)
    .sort((a, b) => b.v - a.v)
  const total = parts.reduce((a, p) => a + p.v, 0)
  if (parts.length < 1 || total <= 0) return null
  return (
    <div className={className}>
      <div className="flex h-1.5 w-full max-w-[260px] gap-[3px] overflow-hidden rounded-full">
        {parts.map((p, i) => (
          <span
            key={p.k}
            className="h-full first:rounded-l-full last:rounded-r-full"
            style={{ width: `${(p.v / total) * 100}%`, background: COLORS[i % COLORS.length] }}
          />
        ))}
      </div>
      <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[11px] tabular-nums text-ink-3">
        {parts.map((p, i) => (
          <span key={p.k} className="flex items-center gap-1">
            <span className="h-1.5 w-1.5 rounded-full" style={{ background: COLORS[i % COLORS.length] }} />
            {label(p.k)} <span className="text-ink-2">{p.v.toFixed(2)}%</span>
          </span>
        ))}
      </div>
    </div>
  )
}
