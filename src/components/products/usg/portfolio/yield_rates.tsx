"use client"

import { useEffect } from "react"
import { USGEarnProvider, useUSGEarnContext } from "../earn/usg_earn_context"
import { useUSGPortfolioContext } from "./usg_portfolio_context"

const Report = () => {
  const { displayRows, isLoading } = useUSGEarnContext()
  const { setOpportunities } = useUSGPortfolioContext()

  useEffect(() => {
    if (!isLoading) setOpportunities(displayRows)
  }, [displayRows, isLoading, setOpportunities])

  return null
}

/**
 * Hands the rates of the Yields page to the portfolio. They come from 8 external calls, so this is only mounted when the
 * wallet has a liquidity position, and only until the rates are there.
 */
export const YieldRates = () => {
  const { liquidityPositions, opportunities } = useUSGPortfolioContext()
  if (!liquidityPositions?.length || opportunities) return null

  return (
    <USGEarnProvider>
      <Report />
    </USGEarnProvider>
  )
}
