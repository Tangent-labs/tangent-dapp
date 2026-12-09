"use client"

import { useEffect, useMemo } from "react"
import { toast } from "react-toastify"
import { formatUnits } from "viem"
import { formatDollar } from "@/lib/number_formatter"
import { useUSGRecordContext } from "../usg_record_context"
import { ToastComponent } from "@/components/design_system/toast"
import { VAPRCalculatorV2 } from "@/v2/record/vapr-calculator"

type VAPRSimulation = {
  isLeveraged: boolean
  initialCollatAmount?: number
  totalCollatAmount?: number
  simulatedCollatAmount?: number
  debtFarming: number
  debtVAPR: number
}

export const VAPRCalculator = () => {
  const {
    setDebtVAPR,
    setIsLeveraged,
    setInitialCollatAmount,
    setTotalCollatAmount,
    setSimulatedCollatAmount,
    setDebtFarming,
    USGInfo,
    chartData,
    debtVAPR,
    isLeveraged,
    initialCollatAmount,
    totalCollatAmount,
    simulatedCollatAmount,
    marketInfo,
    debtFarming,
    onChainData,
    marketData,
  } = useUSGRecordContext()

  const localStorageKey = useMemo(() => `vapr-calculator:${marketInfo?.marketAddress?.toLowerCase()}`, [marketInfo])

  const onClickSaveAndCompute = () => {
    const simulation: VAPRSimulation = {
      isLeveraged,
      debtFarming,
      debtVAPR,
      ...(isLeveraged ? { initialCollatAmount, totalCollatAmount } : { simulatedCollatAmount }),
    }

    try {
      localStorage.setItem(localStorageKey, JSON.stringify(simulation))
      toast.info(ToastComponent, { data: { type: "Notification", content: "vAPR simulation saved." } })
    } catch (err) {
      console.error("Failed to save vAPR simulation : ", err)
    }
  }

  useEffect(() => {
    if (onChainData?.collateralInfos?.positionCollateralUSDValue) {
      setSimulatedCollatAmount(Number(formatUnits(onChainData.collateralInfos.positionCollateralUSDValue, 18)))
    }

    const stored = localStorage.getItem(localStorageKey)

    if (stored) {
      const simulation = JSON.parse(stored) as Partial<VAPRSimulation>

      setIsLeveraged(simulation.isLeveraged || false)
      setInitialCollatAmount(simulation.initialCollatAmount || 0)
      setTotalCollatAmount(simulation.totalCollatAmount || 0)

      if (simulation.simulatedCollatAmount) setSimulatedCollatAmount(simulation.simulatedCollatAmount)
      setDebtFarming(simulation.debtFarming || 0)
      setDebtVAPR(simulation.debtVAPR || 0)
    }
  }, [localStorageKey, onChainData])

  // feeds the bottom neon light card
  const positionMetrics = useMemo(() => {
    // find chartData item closest to the current USG price to determine the current net vAPR
    const netVAPR =
      chartData?.length && USGInfo?.price
        ? chartData.reduce((prev, cur) => (Math.abs(cur.price - USGInfo.price) < Math.abs(prev.price - USGInfo.price) ? cur : prev)).vAPR
        : 0

    const positionDebtUSD = onChainData?.debtInfos?.userDebt ? Number(formatUnits(onChainData.debtInfos.userDebt, 18)) : 0

    const collateralUSD = isLeveraged ? totalCollatAmount : simulatedCollatAmount

    const debtUSD = isLeveraged ? totalCollatAmount - initialCollatAmount + debtFarming || positionDebtUSD : debtFarming || positionDebtUSD

    const accountedCollatAmount = isLeveraged ? initialCollatAmount : simulatedCollatAmount

    const yearlyGains = accountedCollatAmount * (netVAPR / 100)

    const lt = marketData?.constants?.liquidationThreshold ? Number(marketData.constants.liquidationThreshold) / 100000 : 1

    const ltvValue = collateralUSD > 0 ? (debtUSD / collateralUSD) * 100 : 0

    const healthValue = debtUSD > 0 ? (collateralUSD * lt) / debtUSD : 0

    return {
      "Net vAPR": `${netVAPR.toFixed(2)}%`,
      "Yearly gains": formatDollar(yearlyGains, 0),
      LTV: collateralUSD > 0 ? `${ltvValue.toFixed(2)}%` : "-",
      Health: debtUSD > 0 ? healthValue.toFixed(2) : "-",
    }
  }, [chartData, USGInfo, isLeveraged, initialCollatAmount, totalCollatAmount, simulatedCollatAmount, debtFarming, onChainData, marketData])

  return (
    <VAPRCalculatorV2
      metrics={positionMetrics}
      chartData={chartData}
      usgPrice={USGInfo?.price}
      isLeveraged={isLeveraged}
      setIsLeveraged={setIsLeveraged}
      initialCollatAmount={initialCollatAmount}
      setInitialCollatAmount={setInitialCollatAmount}
      totalCollatAmount={totalCollatAmount}
      setTotalCollatAmount={setTotalCollatAmount}
      simulatedCollatAmount={simulatedCollatAmount}
      setSimulatedCollatAmount={setSimulatedCollatAmount}
      debtFarming={debtFarming}
      setDebtFarming={setDebtFarming}
      debtVAPR={debtVAPR}
      setDebtVAPR={setDebtVAPR}
      onSave={onClickSaveAndCompute}
    />
  )
}
