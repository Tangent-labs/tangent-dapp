"use client"

import { useMemo, useState } from "react"
import { formatMillions, formatDollar } from "@/lib/number_formatter"
import { computedProjection } from "../usg_stake_controller"
import { ButtonTab } from "@/components/design_system/inputs/button_tab"
import { TimeChartV2 } from "@/v2/ui/time-chart"
import { COLOR } from "@/v2/theme/colors"

const MS_PER_YEAR = 365.25 * 24 * 60 * 60 * 1000

const TIME_TICK_COUNT = 7

type ForecastMode = "stake" | "unstake"
type RangeKey = "1m" | "3m" | "1y"
type RangeStep = "day" | "month"
type ForecastPoint = { t: number; baseAmount: number; amountWithLiquidity: number }

const formatDayMonth = (ts: number) => new Intl.DateTimeFormat("en-US", { day: "numeric", month: "short" }).format(new Date(ts))
const formatMonth = (ts: number) => new Intl.DateTimeFormat("en-US", { month: "short" }).format(new Date(ts))
const formatMonthYear = (ts: number) => new Intl.DateTimeFormat("en-US", { month: "short", year: "numeric" }).format(new Date(ts))

const addDays = (d: Date, days: number) => {
  const x = new Date(d)
  x.setDate(x.getDate() + days)
  return x
}
const addMonths = (d: Date, months: number) => {
  const targetYear = d.getFullYear()
  const targetMonth = d.getMonth() + months
  const lastDayOfTargetMonth = new Date(targetYear, targetMonth + 1, 0).getDate()
  return new Date(d.getFullYear(), targetMonth, Math.min(d.getDate(), lastDayOfTargetMonth), d.getHours(), d.getMinutes(), d.getSeconds(), d.getMilliseconds())
}
const addYears = (d: Date, years: number) => {
  const x = new Date(d)
  x.setFullYear(x.getFullYear() + years)
  return x
}

const RANGE_CONFIG: Record<
  RangeKey,
  {
    getEndDate: (start: Date) => Date
    step: RangeStep
    formatTick: (ts: number) => string
    formatTooltip: (ts: number) => string
  }
> = {
  "1m": {
    getEndDate: (start) => addMonths(start, 1),
    step: "day",
    formatTick: formatDayMonth,
    formatTooltip: formatDayMonth,
  },
  "3m": {
    getEndDate: (start) => addMonths(start, 3),
    step: "day",
    formatTick: formatDayMonth,
    formatTooltip: formatDayMonth,
  },
  "1y": {
    getEndDate: (start) => addYears(start, 1),
    step: "month",
    formatTick: formatMonth,
    formatTooltip: formatMonthYear,
  },
}

const calculateYAxis = (minValue: number, maxValue: number) => {
  if (minValue === maxValue) {
    const stepSizes = [1, 10, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000, 25000, 40000, 50000, 75000, 100000]
    const max = Math.max(maxValue, 1)
    const stepSize = stepSizes.find((s) => max / s < 6) ?? stepSizes[stepSizes.length - 1]
    return {
      min: 0,
      max: Math.ceil(max / stepSize) * stepSize,
      stepSize,
    }
  }

  const range = maxValue - minValue
  const stepSizes = [10, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000, 25000, 40000, 50000, 75000, 100000]
  const stepSize = stepSizes.find((s) => range / s < 6) ?? stepSizes[stepSizes.length - 1]
  const min = Math.floor(minValue / stepSize) * stepSize
  const max = Math.ceil(maxValue / stepSize) * stepSize
  return { min, max, stepSize }
}

const buildForecastData = ({
  start,
  end,
  step,
  currentInvestment,
  newLiquidity,
  apy,
  currentFeature,
}: {
  start: Date
  end: Date
  step: RangeStep
  currentInvestment: number
  newLiquidity: number
  apy: number
  currentFeature: ForecastMode
}) => {
  const points: ForecastPoint[] = []
  let cursor = new Date(start)
  const adjustedInvestment = currentFeature === "stake" ? currentInvestment + newLiquidity : currentInvestment - newLiquidity

  const pushPoint = (date: Date) => {
    const t = date.getTime()
    const timeInYears = (t - start.getTime()) / MS_PER_YEAR

    points.push({
      t,
      baseAmount: Number(computedProjection(currentInvestment, timeInYears, apy).toFixed(2)),
      amountWithLiquidity: Number(computedProjection(adjustedInvestment, timeInYears, apy).toFixed(2)),
    })
  }

  while (cursor <= end) {
    pushPoint(cursor)
    cursor = step === "day" ? addDays(cursor, 1) : addMonths(cursor, 1)
  }

  if (points.at(-1)?.t !== end.getTime()) {
    pushPoint(end)
  }

  return points
}

interface ForecastGraphProps {
  currentInvestment: number
  newLiquidity: number
  apy: number
  currentFeature: ForecastMode
}

export const ForecastGraph = ({ currentInvestment, newLiquidity, apy, currentFeature }: ForecastGraphProps) => {
  const [range, setRange] = useState<RangeKey>("1m")

  const { data: forecastData, endTs } = useMemo(() => {
    const now = new Date()

    const rangeConfig = RANGE_CONFIG[range]
    const end = rangeConfig.getEndDate(now)
    const startTs = now.getTime()
    const endTs = end.getTime()
    const spanMs = endTs - startTs
    const ticks = Array.from({ length: TIME_TICK_COUNT }, (_, i) => startTs + (spanMs * i) / (TIME_TICK_COUNT - 1))

    return {
      data: buildForecastData({ start: now, end, step: rangeConfig.step, currentInvestment, newLiquidity, apy, currentFeature }),
      ticks,
      fmtTick: rangeConfig.formatTick,
      fmtTooltipLabel: rangeConfig.formatTooltip,
      startTs,
      endTs,
    }
  }, [range, currentInvestment, newLiquidity, apy, currentFeature])

  const allValues = useMemo(() => {
    const base = forecastData.map((d) => d.baseAmount)
    return newLiquidity > 0 ? base.concat(forecastData.map((d) => d.amountWithLiquidity)) : base
  }, [forecastData, newLiquidity])

  const yAxis = calculateYAxis(Math.min(...allValues), Math.max(...allValues))

  const showSecondLine = newLiquidity > 0

  return (
    <>
      <div className="flex w-full items-center justify-between">
        <span className="text-[13px] text-ink-2">Value of your sUSG over time</span>
        <div className="hidden items-end justify-end gap-2 md:flex">
          <ButtonTab onClick={() => setRange("1m")} label="1m" active={range === "1m"} className="rounded-full !py-1" />
          <ButtonTab onClick={() => setRange("3m")} label="3m" active={range === "3m"} className="rounded-full !py-1" />
          <ButtonTab onClick={() => setRange("1y")} label="1y" active={range === "1y"} className="rounded-full !py-1" />
        </div>
      </div>

      {apy && apy > 0 ? (
        <>
          <TimeChartV2
            className="-mx-6 mt-2.5 w-[calc(100%+3rem)]"
            data={forecastData}
            xKey="t"
            series={[
              // no sUSG yet: the current position is a flat $0 line, only the projection is drawn
              ...(currentInvestment > 0 || !showSecondLine ? [{ key: "baseAmount", label: "Current position", color: COLOR.fg, fill: !showSecondLine }] : []),
              ...(showSecondLine ? [{ key: "amountWithLiquidity", label: "With this change", color: COLOR.data }] : []),
            ]}
            format={(v) => "$" + formatMillions(v)}
            valueFormat={(v) => formatDollar(v)}
            domain={[yAxis.min, yAxis.max]}
            height="18rem"
            startLabel="Today"
            endLabel={new Date(endTs).toLocaleDateString("en-US", { day: "numeric", month: "short", year: "numeric" })}
          />
        </>
      ) : (
        <div className="mt-3 flex h-[18rem] w-full items-center justify-center text-subtitle">No APY data</div>
      )}
    </>
  )
}
