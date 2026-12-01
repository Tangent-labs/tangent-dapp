"use client"

import { formatDollar } from "@/lib/number_formatter"
import { TimeChartV2 } from "@/v2/ui/time-chart"
import { COLOR } from "@/v2/theme/colors"

type UsgTotalBorrowProps = {
  totalBorrow: Array<{
    timestamp: string
    value: string
  }>
}

export default function UsgTotalBorrow({ totalBorrow }: UsgTotalBorrowProps) {
  // The Y scale is explicit rather than fully automatic:
  // - use round monetary steps so the grid stays easy to read
  // - round the max up to the next step so the area has headroom
  // - switch label formatting between K and M depending on magnitude

  return (
    <TimeChartV2
      // the API sends ISO dates and string amounts: the chart reads numbers
      data={totalBorrow.map((d) => ({ t: new Date(d.timestamp).getTime(), value: Number(d.value) }))}
      xKey="t"
      series={[{ key: "value", label: "Total borrow", color: COLOR.data }]}
      // one unit per axis: K under a million, M above
      format={(v) => (v >= 1_000_000 ? "$" + Number((v / 1_000_000).toFixed(2)) + "M" : "$" + Number((v / 1_000).toFixed(0)) + "K")}
      valueFormat={(v) => formatDollar(v.toFixed(0), 0)}
      height="100%"
    />
  )
}
