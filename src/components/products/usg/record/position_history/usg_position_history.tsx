"use client"

import moment from "moment"
import { formatUnits } from "viem"
import { UserPosition } from "../../usg_type"
import { useUSGRecordContext } from "../usg_record_context"
import { Switch } from "@/components/ui/switch"
import { formatBigInt, formatDollar } from "@/lib/number_formatter"
import { TokenImage } from "@/components/design_system/structure/token_image"
import { formatActionLabel } from "./usg_position_history_controller"
import { ReliefCard } from "@/components/design_system/structure/relief_card"
import { ArrowUpRight } from "lucide-react"

export function USGPositionHistory() {
  const { isUserConnected, showUserHistoryOnly, setShowUserHistoryOnly } = useUSGRecordContext()

  return (
    <ReliefCard className="p-5">
      <div className="flex items-center justify-between gap-3">
        <span className="text-[15px] font-semibold">Transaction history</span>
        {isUserConnected && (
          <label className="flex cursor-pointer items-center gap-2 text-[13px] text-ink-2">
            Only my transactions
            <Switch checked={showUserHistoryOnly} onCheckedChange={setShowUserHistoryOnly} />
          </label>
        )}
      </div>
      <PositionTableV2 />
    </ReliefCard>
  )
}

function PositionTableV2() {
  const { displayRows, collateralInfo, historyPage, setHistoryPage, historyTotalPages } = useUSGRecordContext()
  const rows = displayRows as UserPosition[]
  const pager =
    "rounded-md px-2.5 py-1 text-ink-2 transition-colors enabled:hover:bg-white/[0.06] enabled:hover:text-white disabled:cursor-not-allowed disabled:opacity-40"

  return (
    <div className="mt-3">
      <div className="v2-scroll max-h-[420px] overflow-auto pr-1">
        <table className="w-full min-w-[640px] text-[13px]">
          <thead className="sticky top-0 bg-surface text-xs text-ink-3">
            <tr className="border-b border-divider">
              <th className="py-2.5 pr-3 text-left font-normal">Action</th>
              <th className="px-3 py-2.5 text-right font-normal">Collateral</th>
              <th className="px-3 py-2.5 text-right font-normal">USG</th>
              <th className="px-3 py-2.5 text-right font-normal">Time</th>
              <th className="py-2.5 pl-3 text-right font-normal">Tx</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-8 text-center text-ink-3">
                  No transactions yet
                </td>
              </tr>
            ) : (
              rows.map((pos) => {
                const label = formatActionLabel(pos.label)
                const liquidation = label === "Self Liquidation" || label === "Liquidation"
                return (
                  <tr key={pos.txHash} className="border-b border-divider transition-colors last:border-0 hover:bg-white/[0.02]">
                    <td className="py-2.5 pr-3">
                      <span className="flex items-center gap-2">
                        {liquidation && <span className="h-1.5 w-1.5 rounded-full bg-negative" />}
                        <span className={liquidation ? "text-negative" : "text-white"}>{label}</span>
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-right tabular-nums">
                      <span className="inline-flex items-center gap-1.5">
                        {formatBigInt(pos.collatAmount, 18, 2)}
                        <TokenImage token={collateralInfo.logoKey} size={16} className="h-4 w-auto" />
                      </span>
                      <div className="text-xs text-ink-3">
                        {formatDollar(formatUnits(BigInt(pos.collatAmount) * BigInt(Number(collateralInfo?.price?.toFixed(0))), 18), 0)}
                      </div>
                    </td>
                    <td className="px-3 py-2.5 text-right tabular-nums">
                      <span className="inline-flex items-center gap-1.5">
                        {formatBigInt(pos.usgAmount, 18, 2)}
                        <TokenImage token="USG" size={16} />
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-right tabular-nums text-ink-2">{moment(pos.date).format("MMM D, YYYY HH:mm")}</td>
                    <td className="py-2.5 pl-3 text-right">
                      <a
                        href={`https://etherscan.io/tx/${pos.txHash}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 tabular-nums text-ink-2 transition-colors hover:text-white"
                      >
                        {pos.txHash.substring(0, 4) + "…" + pos.txHash.substring(pos.txHash.length - 4)}
                        <ArrowUpRight className="h-3 w-3" strokeWidth={1.75} />
                      </a>
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>
      {rows.length > 0 && (
        <div className="mt-3 flex items-center justify-between text-[13px]">
          <button type="button" disabled={historyPage <= 1} onClick={() => setHistoryPage(historyPage - 1)} className={pager}>
            Previous
          </button>
          <span className="tabular-nums text-ink-3">
            Page {historyPage} of {historyTotalPages}
          </span>
          <button type="button" disabled={historyPage >= historyTotalPages} onClick={() => setHistoryPage(historyPage + 1)} className={pager}>
            Next
          </button>
        </div>
      )}
    </div>
  )
}
