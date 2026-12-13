"use client"

import { useMemo } from "react"
import { toast } from "react-toastify"
import { formatDollar } from "@/lib/number_formatter"
import { VAPRCalculatorV2 } from "@/v2/record/vapr-calculator"
import { ToastComponent } from "@/components/design_system/toast"
import { BorrowPosition, VaprSimulation } from "@/components/products/usg/portfolio/usg_portfolio_type"
import { computeVaprCurve, getVaprAtPrice, saveSimulation } from "@/components/products/usg/portfolio/usg_portfolio_controller"

/** The calculator of the market page, on one position. Saving is shared: both pages read the same simulation. */
export function PositionCalculator({
  position,
  usgPrice,
  simulation: s,
  onChange,
  onSaved,
}: {
  position: BorrowPosition
  usgPrice: number
  simulation: VaprSimulation
  onChange: (change: Partial<VaprSimulation>) => void
  onSaved: () => void
}) {
  const curve = useMemo(() => computeVaprCurve(position.row, position.marketAprs, s), [position, s])

  // Same four results as the market page
  const metrics = useMemo(() => {
    const net = getVaprAtPrice(curve, usgPrice) ?? 0
    const collateral = s.isLeveraged ? s.totalCollatAmount : s.simulatedCollatAmount
    const debt = (s.isLeveraged ? s.totalCollatAmount - s.initialCollatAmount + s.debtFarming : s.debtFarming) || position.debt
    const ownCollateral = s.isLeveraged ? s.initialCollatAmount : s.simulatedCollatAmount
    return {
      "Net vAPR": `${net.toFixed(2)}%`,
      "Yearly gains": formatDollar((ownCollateral * net) / 100, 0),
      LTV: collateral > 0 ? `${((debt / collateral) * 100).toFixed(2)}%` : "-",
      Health: debt > 0 ? ((collateral * position.liquidationLtv) / 100 / debt).toFixed(2) : "-",
    }
  }, [curve, usgPrice, s, position])

  return (
    <VAPRCalculatorV2
      flat
      metrics={metrics}
      chartData={curve}
      usgPrice={usgPrice}
      isLeveraged={s.isLeveraged}
      setIsLeveraged={(isLeveraged) => onChange({ isLeveraged })}
      initialCollatAmount={s.initialCollatAmount}
      setInitialCollatAmount={(initialCollatAmount) => onChange({ initialCollatAmount })}
      totalCollatAmount={s.totalCollatAmount}
      setTotalCollatAmount={(totalCollatAmount) => onChange({ totalCollatAmount })}
      simulatedCollatAmount={s.simulatedCollatAmount}
      setSimulatedCollatAmount={(simulatedCollatAmount) => onChange({ simulatedCollatAmount })}
      debtFarming={s.debtFarming}
      setDebtFarming={(debtFarming) => onChange({ debtFarming })}
      debtVAPR={s.debtVAPR}
      setDebtVAPR={(debtVAPR) => onChange({ debtVAPR })}
      onSave={() => {
        try {
          saveSimulation(position.marketAddress, s)
          onSaved()
          toast.info(ToastComponent, { data: { type: "Notification", content: "vAPR simulation saved." } })
        } catch (err) {
          console.error("Failed to save vAPR simulation : ", err)
        }
      }}
    />
  )
}
