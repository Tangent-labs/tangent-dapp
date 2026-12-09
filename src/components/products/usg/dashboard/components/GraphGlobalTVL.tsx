"use client"

import { formatMillions } from "@/lib/number_formatter"
import { TVLData } from "../../usg_type"
import { ReliefCard } from "@/components/design_system/structure/relief_card"
import { ButtonTab } from "@/components/design_system/inputs/button_tab"
import { formatYAxis } from "../dashboard_controller"
import { TimeChartV2 } from "@/v2/ui/time-chart"
import { ChartHeadV2, ChartLegendV2, rangeChange } from "@/v2/ui/chart"
import { COLOR, SERIES } from "@/v2/theme/colors"

type MarketDebtProps = {
  protocolCurrentTVL: TVLData
  tvl: TVLData[]
  tvlSelectedTab: string
  fetchTVLData: (range: string) => void
}

const TVL_CATEGORY_METADATA: Record<string, { label: string; className: string }> = {
  markets: { label: "Markets", className: "text-row-tonic" },
  pegkeepers: { label: "Peg Keepers", className: "text-dash-keepers" },
  susg: { label: "sUSG", className: "text-dash-susg" },
}

const SERIES_CONFIG = [
  { key: "markets" as keyof TVLData, stroke: COLOR.data, gradient: "tvl-marketsGradient", name: "Markets" },
  { key: "pegkeepers" as keyof TVLData, stroke: SERIES.gold, gradient: "tvl-pegKeepersGradient", name: "Peg Keepers" },
  { key: "susg" as keyof TVLData, stroke: SERIES.violet, gradient: "tvl-susgGradient", name: "SUSG" },
]

export const GraphGlobalTVL = ({ fetchTVLData, tvlSelectedTab, protocolCurrentTVL, tvl }: MarketDebtProps) => {
  // every series stays on the chart and in the legend on every range, Peg Keepers included when it is at zero
  const visibleSeries = SERIES_CONFIG

  const sortedSeries = tvl?.length
    ? [...visibleSeries].sort((a, b) => {
        const avgA = tvl.reduce((sum, d) => sum + ((d[a.key] as number) ?? 0), 0) / tvl.length
        const avgB = tvl.reduce((sum, d) => sum + ((d[b.key] as number) ?? 0), 0) / tvl.length
        return avgA - avgB
      })
    : SERIES_CONFIG

  return (
    <ReliefCard className="flex h-full w-full flex-col items-start justify-start p-5">
      <div className="mb-3 w-full">
        <ChartHeadV2
          label="TVL"
          value={`$${formatMillions(protocolCurrentTVL?.total)}`}
          change={
            tvlSelectedTab === "all"
              ? undefined
              : rangeChange(
                  tvl?.[0] ? ((tvl[0].markets as number) ?? 0) + ((tvl[0].pegkeepers as number) ?? 0) + ((tvl[0].susg as number) ?? 0) : undefined,
                  tvl?.at(-1)
                    ? ((tvl.at(-1)!.markets as number) ?? 0) + ((tvl.at(-1)!.pegkeepers as number) ?? 0) + ((tvl.at(-1)!.susg as number) ?? 0)
                    : undefined
                )
          }
          right={
            <div className="flex gap-2">
              <ButtonTab onClick={() => fetchTVLData("1w")} label="1w" active={tvlSelectedTab === "1w"} className="rounded-full !py-1" />
              <ButtonTab onClick={() => fetchTVLData("1m")} label="1m" active={tvlSelectedTab === "1m"} className="rounded-full !py-1" />
              <ButtonTab onClick={() => fetchTVLData("3m")} label="3m" active={tvlSelectedTab === "3m"} className="rounded-full !py-1" />
              <ButtonTab onClick={() => fetchTVLData("1y")} label="1y" active={tvlSelectedTab === "1y"} className="rounded-full !py-1" />
              <ButtonTab onClick={() => fetchTVLData("all")} label="all" active={tvlSelectedTab === "all"} className="rounded-full !py-1" />
            </div>
          }
        />
        {protocolCurrentTVL && protocolCurrentTVL?.total > 0 && (
          <ChartLegendV2
            items={visibleSeries.map((c) => ({
              color: c.stroke,
              label: TVL_CATEGORY_METADATA[c.key as string].label,
              value: formatMillions(protocolCurrentTVL[c.key as keyof typeof protocolCurrentTVL] as number),
              share: `${(((protocolCurrentTVL[c.key as keyof typeof protocolCurrentTVL] as number) / protocolCurrentTVL.total) * 100).toFixed(1)}%`,
            }))}
          />
        )}
      </div>
      {/* CHART */}
      <TimeChartV2
        className="-mx-5 -mb-5 mt-2 w-[calc(100%+2.5rem)]"
        data={tvl}
        xKey="date"
        stacked
        series={sortedSeries.map((s) => ({ key: s.key as string, label: TVL_CATEGORY_METADATA[s.key as string]?.label ?? s.name, color: s.stroke }))}
        format={formatYAxis}
      />
    </ReliefCard>
  )
}
