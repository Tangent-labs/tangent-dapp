"use client"

import { useMemo } from "react"
import { formatMillions } from "@/lib/number_formatter"
import { LiquidityRange, LpLiquidityHistory } from "../../usg_type"
import { ReliefCard } from "@/components/design_system/structure/relief_card"
import { ButtonTab } from "@/components/design_system/inputs/button_tab"
import { formatYAxis } from "../dashboard_controller"
import { cn } from "@/lib/utils"
import { TimeChartV2 } from "@/v2/ui/time-chart"
import { ChartHeadV2, ChartLegendV2 } from "@/v2/ui/chart"
import { COLOR, SERIES } from "@/v2/theme/colors"

type GraphLpLiquidityProps = {
  liquidity: LpLiquidityHistory
  selectedTab: LiquidityRange
  fetchLiquidity: (range: LiquidityRange) => void
}

const RANGES: LiquidityRange[] = ["1w", "1m", "1y", "all"]

// Class names are spelled out so Tailwind picks them up
// V2: blue first, then quiet tints (no green, no yellow)
const V2_PALETTE = [
  { stroke: COLOR.data, className: "text-data-primary" },
  { stroke: SERIES.violet, className: "text-[color:var(--tgt-v2-series-violet)]" },
  { stroke: SERIES.pink, className: "text-[color:var(--tgt-v2-series-pink)]" },
  { stroke: SERIES.gold, className: "text-[color:var(--tgt-v2-series-gold)]" },
  { stroke: SERIES.slate, className: "text-[color:var(--tgt-v2-series-slate)]" },
  { stroke: COLOR.ink3, className: "text-ink-3" },
]
const PALETTE = V2_PALETTE

export const GraphLpLiquidity = ({ liquidity, selectedTab, fetchLiquidity }: GraphLpLiquidityProps) => {
  // Pivot per-LP histories into one row per date; LPs created later count as 0 before their first point
  const data = useMemo(() => {
    const rows = new Map<number, { date: number; [lpName: string]: number }>()
    liquidity.lps.forEach((lp) =>
      lp.history.forEach(({ date, liquidityUsd }) => {
        const ts = new Date(date).getTime()
        if (!rows.has(ts)) rows.set(ts, { date: ts })
        rows.get(ts)![lp.lpName] = liquidityUsd
      })
    )
    return [...rows.values()]
      .sort((a, b) => a.date - b.date)
      .map((row) => ({ ...Object.fromEntries(liquidity.lps.map((lp) => [lp.lpName, 0])), ...row }) as typeof row)
  }, [liquidity])

  // Smallest LP at the bottom of the stack, same as the TVL graph
  const series = useMemo(
    () =>
      liquidity.lps
        .map((lp, i) => ({
          key: lp.lpName,
          avg: lp.history.reduce((sum, h) => sum + h.liquidityUsd, 0) / Math.max(1, data.length),
          ...PALETTE[i % PALETTE.length],
        }))
        .sort((a, b) => a.avg - b.avg),
    [liquidity, data.length]
  )

  return (
    <ReliefCard className="flex w-full flex-col items-start justify-start p-5">
      <div className={cn("flex w-full justify-between", "items-start")}>
        <ChartHeadV2 label="LP liquidity" value={"$" + formatMillions(liquidity.total)} />

        <div className="flex gap-2">
          {RANGES.map((range) => (
            <ButtonTab key={range} onClick={() => fetchLiquidity(range)} label={range} active={selectedTab === range} className="rounded-full !py-1" />
          ))}
        </div>
      </div>

      <div className="mb-3 w-full">
        <ChartLegendV2
          items={[...series].reverse().map((s) => {
            // Current split: each LP's latest point, as a share of the sum of latest points
            const lp = liquidity.lps.find((l) => l.lpName === s.key)
            const now = lp?.history.at(-1)?.liquidityUsd ?? 0
            const sum = liquidity.lps.reduce((acc, l) => acc + (l.history.at(-1)?.liquidityUsd ?? 0), 0)
            return {
              color: s.stroke,
              label: s.key,
              value: formatMillions(now),
              share: sum > 0 ? `${((now / sum) * 100).toFixed(1)}%` : undefined,
            }
          })}
        />
      </div>

      {/* CHART */}
      <TimeChartV2
        className="-mx-5 -mb-5 mt-2 w-[calc(100%+2.5rem)]"
        grow
        data={data}
        xKey="date"
        stacked
        series={series.map((s) => ({ key: s.key, label: s.key, color: s.stroke }))}
        format={formatYAxis}
      />
    </ReliefCard>
  )
}
