"use client"

import { useState } from "react"
import { cn } from "@/lib/utils"
import { Roll } from "@/v2/ui/roll"
import { Term } from "@/v2/ui/term"
import { SERIES } from "@/v2/theme/colors"
import { ProductKey, PortfolioProduct } from "@/components/products/usg/portfolio/usg_portfolio_context"
import { pct, usd } from "./ui"

const PERIODS = { Day: 1 / 365, Week: 7 / 365, Month: 1 / 12, Year: 1 } as const
type Period = keyof typeof PERIODS

const TONE: Record<ProductKey, string> = { collateral: SERIES.blue, liquidity: SERIES.violet, savings: SERIES.gold, wallet: SERIES.slate }

const GRID = "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,0.7fr)_minmax(0,1fr)]"

/** Where the money is and what it earns at today's rates. */
export function Products({ products, assetsUsd, yearlyUsd }: { products: PortfolioProduct[]; assetsUsd: number; yearlyUsd: number | undefined }) {
  const [period, setPeriod] = useState<Period>("Year")
  const earned = (yearly: number | undefined) => usd(yearly === undefined ? undefined : yearly * PERIODS[period])
  const tone = (yearly: number | undefined) => (yearly !== undefined && yearly < 0 ? "text-negative" : undefined)
  const share = (p: PortfolioProduct) => {
    const percent = (p.valueUsd / assetsUsd) * 100
    return percent < 0.01 ? "<0.01%" : pct(percent)
  }

  return (
    <section className="mt-10 rounded-2xl border border-hairline bg-surface p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-[15px] font-semibold">By product</h2>
        <div
          role="radiogroup"
          aria-label="Earnings period"
          className="flex h-9 items-center gap-0.5 rounded-[10px] bg-white/[0.03] p-1 ring-1 ring-inset ring-hairline"
        >
          {(Object.keys(PERIODS) as Period[]).map((p) => (
            <button
              key={p}
              type="button"
              role="radio"
              aria-checked={period === p}
              onClick={() => setPeriod(p)}
              className={cn(
                "h-7 rounded-[6px] px-3 text-[12px] font-medium transition-colors",
                period === p ? "bg-white/[0.09] text-white" : "text-ink-3 hover:text-ink-2"
              )}
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      {products.length > 1 && (
        <div aria-hidden className="mt-4 flex h-2 gap-0.5 overflow-hidden rounded-full">
          {products.map((p) => (
            <span key={p.key} className="min-w-[3px]" style={{ width: `${(p.valueUsd / assetsUsd) * 100}%`, background: TONE[p.key] }} />
          ))}
        </div>
      )}

      <div className={cn(GRID, "mt-4 pb-2 text-xs text-ink-3")}>
        <span>Product</span>
        <span className="hidden md:block">Value</span>
        <span className="hidden md:block">Share</span>
        <span>
          <Term
            align="end"
            info="Estimate from your positions and today's rates, interest on your debt deducted. Positions without a published rate count for zero."
          >
            Est. per {period.toLowerCase()}
          </Term>
        </span>
      </div>
      {products.map((p) => (
        <div key={p.key} className={cn(GRID, "border-t border-white/[0.06] py-3 text-[14px]")}>
          <span className="min-w-0">
            <span className="flex items-center gap-2.5 font-semibold">
              <span aria-hidden className="h-2 w-2 shrink-0 rounded-full" style={{ background: TONE[p.key] }} />
              {p.label}
            </span>
            <span className="mt-0.5 block pl-[18px] text-xs tabular-nums text-ink-3 md:hidden">
              {usd(p.valueUsd)} · {share(p)}
            </span>
          </span>
          <span className="hidden tabular-nums md:block">{usd(p.valueUsd)}</span>
          <span className="hidden tabular-nums text-ink-2 md:block">{share(p)}</span>
          <Roll className={tone(p.yearlyUsd)} value={earned(p.yearlyUsd)} />
        </div>
      ))}
      {products.length > 1 && (
        <div className={cn(GRID, "border-t border-hairline pt-3 text-[14px] font-medium")}>
          <span>Total</span>
          <span className="hidden tabular-nums md:block">{usd(assetsUsd)}</span>
          <span className="hidden md:block" />
          <Roll className={tone(yearlyUsd)} value={earned(yearlyUsd)} />
        </div>
      )}
    </section>
  )
}
