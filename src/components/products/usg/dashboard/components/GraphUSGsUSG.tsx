import { formatMillions } from "@/lib/number_formatter"
import { ReliefCard } from "@/components/design_system/structure/relief_card"
import { ButtonTab } from "@/components/design_system/inputs/button_tab"
import { TimeChartV2 } from "@/v2/ui/time-chart"
import { ChartHeadV2, ChartLegendV2, rangeChange } from "@/v2/ui/chart"
import { COLOR, SERIES } from "@/v2/theme/colors"

type MarketDebtProps = {
  USGCurrentSupply: number
  sUSGCurrentSupply: number
  USGsUSGTotalSupplyData: {
    date: number
    usg?: number | null | undefined
    susg?: number | null | undefined
  }[]
  totalSupplySelectedTab: string
  fetchTotalSupplyData: (range: string) => void
}

export const GraphUSGsUSG = ({
  fetchTotalSupplyData,
  totalSupplySelectedTab,
  sUSGCurrentSupply,
  USGCurrentSupply,
  USGsUSGTotalSupplyData,
}: MarketDebtProps) => {
  return (
    <ReliefCard className="flex h-full w-full flex-col items-start justify-start p-5">
      <div className="mb-3 w-full">
        <ChartHeadV2
          label="Total supply"
          value={`$${formatMillions(USGCurrentSupply)}`}
          change={
            totalSupplySelectedTab === "all"
              ? undefined
              : rangeChange(USGsUSGTotalSupplyData[0]?.usg ?? undefined, USGsUSGTotalSupplyData.at(-1)?.usg ?? undefined)
          }
          right={
            <div className="flex gap-2">
              <ButtonTab onClick={() => fetchTotalSupplyData("1w")} label="1w" active={totalSupplySelectedTab === "1w"} className="rounded-full !py-1" />
              <ButtonTab onClick={() => fetchTotalSupplyData("1m")} label="1m" active={totalSupplySelectedTab === "1m"} className="rounded-full !py-1" />
              <ButtonTab onClick={() => fetchTotalSupplyData("3m")} label="3m" active={totalSupplySelectedTab === "3m"} className="rounded-full !py-1" />
              <ButtonTab onClick={() => fetchTotalSupplyData("1y")} label="1y" active={totalSupplySelectedTab === "1y"} className="rounded-full !py-1" />
              <ButtonTab onClick={() => fetchTotalSupplyData("all")} label="all" active={totalSupplySelectedTab === "all"} className="rounded-full !py-1" />
            </div>
          }
        />
        {USGCurrentSupply + sUSGCurrentSupply > 0 && (
          <ChartLegendV2
            items={[
              {
                color: COLOR.data,
                label: "USG",
                value: formatMillions(USGCurrentSupply),
                share: `${((USGCurrentSupply / (sUSGCurrentSupply + USGCurrentSupply)) * 100).toFixed(1)}%`,
              },
              {
                color: SERIES.violet,
                label: "sUSG",
                value: formatMillions(sUSGCurrentSupply),
                share: `${((sUSGCurrentSupply / (sUSGCurrentSupply + USGCurrentSupply)) * 100).toFixed(1)}%`,
              },
            ]}
          />
        )}
      </div>
      <TimeChartV2
        className="-mx-5 -mb-5 mt-2 w-[calc(100%+2.5rem)]"
        data={USGsUSGTotalSupplyData}
        xKey="date"
        series={[
          { key: "usg", label: "USG", color: COLOR.data },
          { key: "susg", label: "sUSG", color: SERIES.violet },
        ]}
        format={(v) => "$" + formatMillions(v)}
      />
    </ReliefCard>
  )
}
