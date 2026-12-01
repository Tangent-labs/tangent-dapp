"use client"

import { cn } from "@/lib/utils"
import { TimeChartV2 } from "@/v2/ui/time-chart"
import { ChartHeadV2, rangeChange } from "@/v2/ui/chart"

import { formatDollar } from "@/lib/number_formatter"
import { ButtonTab } from "@/components/design_system/inputs/button_tab"
import { ReliefCard } from "@/components/design_system/structure/relief_card"

type PricePoint = {
  date: number
  uv: number
}

type GraphTokenPriceProps = {
  token: "USG" | "sUSG"
  title: string
  selectedTab: string
  data: PricePoint[]
  fetchPriceHistoryData: (token: "USG" | "sUSG", range: string) => void
  accentColor: string
  gradientStart: string
}

/** V2 price ticks: as many decimals as the round step needs, at least two ($0.995, $0.9975, $1.00) */
const priceTickV2 = (v: number) => {
  const decimals = Math.max(2, Number(v.toFixed(4)).toString().split(".")[1]?.length ?? 0)
  return formatDollar(v, decimals)
}

export const GraphTokenPrice = ({ token, title, selectedTab, data, fetchPriceHistoryData, accentColor }: GraphTokenPriceProps) => {
  const latestPoint = data.at(-1)
  const latestValue = latestPoint?.uv ?? 0
  const values = data.map((point) => point.uv)
  const minValue = values.length ? Math.min(...values) : 0
  const maxValue = values.length ? Math.max(...values) : 0
  const spread = Math.max(maxValue - minValue, 0.0001)
  const padding = Math.max(spread * 0.2, 0.0001)
  const domainMin = minValue - padding
  // V2 USG chart is read against the peg, so $1.00 always sits inside the frame
  const pegMode = token === "USG"
  const domainMax = pegMode ? Math.max(maxValue + padding, 1 + padding * 0.5) : maxValue + padding

  return (
    <ReliefCard className="flex h-full w-full flex-col items-start justify-start p-5">
      <div className={cn("flex w-full justify-between", "items-start")}>
        <ChartHeadV2 label={`${title} price`} value={formatDollar(latestValue, 4)} change={rangeChange(data[0]?.uv, latestPoint?.uv)} />

        <div className="flex gap-2">
          <ButtonTab onClick={() => fetchPriceHistoryData(token, "1d")} label="1d" active={selectedTab === "1d"} className="rounded-full !py-1" />
          <ButtonTab onClick={() => fetchPriceHistoryData(token, "1w")} label="1w" active={selectedTab === "1w"} className="rounded-full !py-1" />
          <ButtonTab onClick={() => fetchPriceHistoryData(token, "1m")} label="1m" active={selectedTab === "1m"} className="rounded-full !py-1" />
          <ButtonTab onClick={() => fetchPriceHistoryData(token, "1y")} label="1y" active={selectedTab === "1y"} className="rounded-full !py-1" />
          <ButtonTab onClick={() => fetchPriceHistoryData(token, "all")} label="all" active={selectedTab === "all"} className="rounded-full !py-1" />
        </div>
      </div>

      <TimeChartV2
        className="-mx-5 -mb-5 mt-4 w-[calc(100%+2.5rem)]"
        data={data}
        xKey="date"
        series={[{ key: "uv", label: `${title} price`, color: accentColor }]}
        format={priceTickV2}
        valueFormat={(v) => formatDollar(v, 4)}
        domain={[domainMin, domainMax]}
        baseValue={pegMode ? 1 : undefined}
        reference={pegMode ? { y: 1, label: "Peg $1.00" } : undefined}
      />
    </ReliefCard>
  )
}
