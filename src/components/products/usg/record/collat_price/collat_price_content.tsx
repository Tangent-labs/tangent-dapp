"use client"

import { CollateralGraph } from "../usg_collateral_price"
import { useUSGRecordContext } from "../usg_record_context"
import { useCollateralPriceContext } from "./collat_price_context"
import { cn } from "@/lib/utils"

const timeWindowsCrv = ["15m", "1h", "6h", "1d", "7d"]
const timeWindowsPendle = ["1h", "1d", "1w"]

export function USGCollateralPrice() {
  const { timeWindow, graphData, oraclePriceData, isPending, marketInfo, selectTab } = useCollateralPriceContext()

  const { liquidationPrice, collateralInfo } = useUSGRecordContext()

  const windows = marketInfo.marketType === "Pendle_PT" ? timeWindowsPendle : timeWindowsCrv
  return (
    <section className="w-full">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-[20px] font-semibold tracking-[-0.01em]">Collateral price</h2>
          <p className="mt-1 text-[13px] text-ink-2">
            Market price of one {collateralInfo?.symbol?.replaceAll("-", "/")} token: market candles, oracle price in blue, your liquidation price in amber.
          </p>
        </div>
        <div role="tablist" className="flex gap-0.5 rounded-lg bg-white/[0.04] p-0.5">
          {windows.map((tw) => (
            <button
              key={tw}
              role="tab"
              aria-selected={timeWindow === tw}
              onClick={() => selectTab(tw)}
              className={cn(
                "h-7 rounded-md px-2.5 text-xs font-medium tabular-nums transition-colors duration-150",
                timeWindow === tw ? "bg-white/[0.09] text-white" : "text-ink-3 hover:text-ink-2"
              )}
            >
              {tw}
            </button>
          ))}
        </div>
      </div>
      <div className="mt-4 rounded-2xl border border-hairline bg-surface p-2">
        <CollateralGraph liquidationPrice={liquidationPrice} isPending={isPending} graphData={graphData} oraclePriceData={oraclePriceData} />
      </div>
    </section>
  )
}
