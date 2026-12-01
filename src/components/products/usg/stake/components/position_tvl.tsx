import { useMemo, useState } from "react"
import { TimeChartV2 } from "@/v2/ui/time-chart"
import { TVLData } from "../../usg_type"
import { formatMillions } from "@/lib/number_formatter"
import { convertRange } from "@/components/products/root/root_controller"
import { ButtonTab } from "@/components/design_system/inputs/button_tab"
import { COLOR } from "@/v2/theme/colors"

const TIME_TICK_COUNT = 7

type RangeKey = "1m" | "3m" | "1y"
type TvlHistoryPoint = {
  date: number
  uv: number
}

type PositionTVLProps = {
  tvl: TVLData[]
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

const formatYAxis = (tick: number) => `$${formatMillions(tick)}`

export const PositionTVL = ({ tvl }: PositionTVLProps) => {
  const [selectedRange, setSelectedRange] = useState<RangeKey>("1m")

  // No fetch here: the range is filtered locally from the TVL history already loaded by the root context
  const { data, latestPoint } = useMemo(() => {
    const rangeConfig = RANGE_CONFIG[selectedRange]

    const fullHistory: TvlHistoryPoint[] = (tvl ?? [])
      .map((point) => ({ date: point.date, uv: point.susg }))
      .filter((point) => Number.isFinite(point.date) && Number.isFinite(point.uv))
      .sort((a, b) => a.date - b.date)

    const lastTs = fullHistory.at(-1)?.date ?? 0
    const rangeMs = convertRange(selectedRange) ?? 0
    const validHistory = fullHistory.filter((point) => point.date >= lastTs - rangeMs)

    if (validHistory.length === 0) {
      return {
        data: [],
        ticks: [],
        fmtTick: rangeConfig.formatTick,
        fmtTooltipLabel: rangeConfig.formatTooltip,
        startTs: 0,
        endTs: 0,
        latestPoint: undefined,
      }
    }

    const startTs = validHistory[0].date
    const endTs = lastTs
    const spanMs = endTs - startTs

    return {
      data: validHistory,
      ticks: spanMs <= 0 ? [startTs] : Array.from({ length: TIME_TICK_COUNT }, (_, i) => startTs + (spanMs * i) / (TIME_TICK_COUNT - 1)),
      fmtTick: rangeConfig.formatTick,
      fmtTooltipLabel: rangeConfig.formatTooltip,
      startTs,
      endTs,
      latestPoint: validHistory.at(-1),
    }
  }, [tvl, selectedRange])

  const hasTvlHistory = latestPoint != null

  return (
    <>
      <div className="flex w-full items-center justify-between">
        <div className="flex items-center justify-start gap-3">
          <div className="text-[13px] text-ink-2">
            Total value locked <span className="ml-1.5 text-[15px] font-semibold tabular-nums text-white">${formatMillions(latestPoint?.uv ?? 0)}</span>
          </div>
        </div>

        <div className="hidden items-end justify-end gap-2 md:flex">
          {RANGE_KEYS.map((range) => (
            <ButtonTab key={range} onClick={() => setSelectedRange(range)} label={range} active={selectedRange === range} className="rounded-full !py-1" />
          ))}
        </div>
      </div>

      {hasTvlHistory ? (
        <TimeChartV2
          className="-mx-6 mt-2.5 w-[calc(100%+3rem)]"
          data={data}
          xKey="date"
          series={[{ key: "uv", label: "TVL", color: COLOR.data }]}
          format={formatYAxis}
          valueFormat={(v) => "$" + formatMillions(v)}
          height="18rem"
        />
      ) : (
        <div className="mb mt-3 flex h-[18rem] w-full items-center justify-center text-subtitle">No TVL data</div>
      )}
    </>
  )
}
