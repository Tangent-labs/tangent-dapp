import { useMemo } from "react"
import { TimeChartV2 } from "@/v2/ui/time-chart"
import { COLOR } from "@/v2/theme/colors"

import { ButtonTab } from "@/components/design_system/inputs/button_tab"

const CLEAN_DATA_STARTING_TIMESTAMP = 1779752700000
const TIME_TICK_COUNT = 7

type RangeKey = "1m" | "3m" | "1y"
type ApyHistoryPoint = {
  date: number
  uv: number
}

type PositionAPRProps = {
  apy: number
  token?: string
  fetchsUSGHistoryAPY: (range: string) => Promise<void>
  sUSGSelectedTab: string
  apyHistory: ApyHistoryPoint[]
}

const formatDayMonth = (ts: number) => new Intl.DateTimeFormat("en-US", { day: "numeric", month: "short" }).format(new Date(ts))
const formatMonth = (ts: number) => new Intl.DateTimeFormat("en-US", { month: "short" }).format(new Date(ts))
const formatMonthYear = (ts: number) => new Intl.DateTimeFormat("en-US", { month: "short", year: "numeric" }).format(new Date(ts))

const RANGE_CONFIG: Record<
  RangeKey,
  {
    formatTick: (ts: number) => string
    formatTooltip: (ts: number) => string
  }
> = {
  "1m": {
    formatTick: formatDayMonth,
    formatTooltip: formatDayMonth,
  },
  "3m": {
    formatTick: formatDayMonth,
    formatTooltip: formatDayMonth,
  },
  "1y": {
    formatTick: formatMonth,
    formatTooltip: formatMonthYear,
  },
}

const RANGE_KEYS = Object.keys(RANGE_CONFIG) as RangeKey[]

const isRangeKey = (range: string): range is RangeKey => RANGE_KEYS.includes(range as RangeKey)

const formatYAxis = (tick: number) => `${tick}%`

export const PositionAPR = ({ fetchsUSGHistoryAPY, sUSGSelectedTab, apyHistory }: PositionAPRProps) => {
  const selectedRange: RangeKey = isRangeKey(sUSGSelectedTab) ? sUSGSelectedTab : "1m"

  const { data, averageApy, latestPoint } = useMemo(() => {
    const rangeConfig = RANGE_CONFIG[selectedRange]

    const validHistory = apyHistory
      .filter((p) => p?.date > CLEAN_DATA_STARTING_TIMESTAMP)
      .filter((point) => Number.isFinite(point.date) && Number.isFinite(point.uv))

    if (validHistory.length === 0) {
      return {
        data: [],
        averageApy: 0,
        ticks: [],
        fmtTick: rangeConfig.formatTick,
        fmtTooltipLabel: rangeConfig.formatTooltip,
        startTs: 0,
        endTs: 0,
        latestPoint: undefined,
      }
    }

    const dates = validHistory.map((point) => point.date)
    const startTs = Math.min(...dates)
    const endTs = Math.max(...dates)
    const spanMs = endTs - startTs
    const averageApy = validHistory.filter((p) => p?.date > CLEAN_DATA_STARTING_TIMESTAMP).reduce((acc, point) => acc + point.uv, 0) / validHistory.length

    return {
      data: validHistory,
      averageApy,
      ticks: spanMs <= 0 ? [startTs] : Array.from({ length: TIME_TICK_COUNT }, (_, i) => startTs + (spanMs * i) / (TIME_TICK_COUNT - 1)),
      fmtTick: rangeConfig.formatTick,
      fmtTooltipLabel: rangeConfig.formatTooltip,
      startTs,
      endTs,
      latestPoint: validHistory.at(-1),
    }
  }, [apyHistory, selectedRange])

  const hasApyHistory = latestPoint != null

  return (
    <>
      <div className="flex w-full items-center justify-between">
        <span className="text-[13px] text-ink-2">APY over time</span>

        <div className="hidden items-end justify-end gap-2 md:flex">
          {RANGE_KEYS.map((range) => (
            <ButtonTab key={range} onClick={() => fetchsUSGHistoryAPY(range)} label={range} active={selectedRange === range} className="rounded-full !py-1" />
          ))}
        </div>
      </div>

      {hasApyHistory ? (
        <TimeChartV2
          className="-mx-6 mt-2.5 w-[calc(100%+3rem)]"
          data={data}
          xKey="date"
          series={[{ key: "uv", label: "APY", color: COLOR.data }]}
          format={formatYAxis}
          valueFormat={(v) => v.toFixed(2) + "%"}
          height="18rem"
          reference={Number.isFinite(averageApy) ? { y: averageApy, label: "avg " + averageApy.toFixed(2) + "%" } : undefined}
        />
      ) : (
        <div className="mb mt-3 flex h-[18rem] w-full items-center justify-center text-subtitle">No APY data</div>
      )}
    </>
  )
}
