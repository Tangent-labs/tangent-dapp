"use client"

import { formatEther, zeroAddress } from "viem"
import { createContext, ReactNode, useCallback, useContext, useMemo, useState } from "react"
import { toastTx } from "@/components/design_system/toast"
import { useWalletConnexionContext } from "@/components/products/wallet/wallet_connexion_context"
import { useRootContext } from "../../root/root_context"
import { useUSGContext } from "../usg_context"
import { AprOpportunityItem, ClaimData } from "../usg_type"
import { getUSGMarketsData } from "../list/usg_market_controller"
import { matchBlockChainErrors } from "../record/usg_record_controller"
import { doMultiClaim, doSimpleClaim, transformClaimOnChainData } from "../claim/usg_claim_controller"
import { findOpportunity, getBorrowYearlyUsd, loadClaims, loadLiquidity, toBorrowPositions } from "./usg_portfolio_controller"
import { BorrowPosition, LiquidityPosition } from "./usg_portfolio_type"
import { useWalletSource } from "./use_wallet_source"

export type ProductKey = "collateral" | "liquidity" | "savings" | "wallet"

/** `yearlyUsd` is undefined while the rates are unknown. */
export type PortfolioProduct = { key: ProductKey; label: string; valueUsd: number; yearlyUsd: number | undefined }

type USGPortfolioContextValues = {
  // The wallet status is known and no wallet is connected
  isDisconnected: boolean
  isLoading: boolean
  // Every product has answered: a total shown earlier would jump
  areTotalsReady: boolean
  hasFailed: boolean
  retry: () => void

  usgPrice: number
  borrowPositions: BorrowPosition[]

  // undefined while loading
  liquidityPositions: LiquidityPosition[] | undefined
  hasLiquidityFailed: boolean
  retryLiquidity: () => void
  // Rates of the Yields page, loaded by <YieldRates> only when the wallet has a liquidity position
  opportunities: AprOpportunityItem[] | undefined
  setOpportunities: (rows: AprOpportunityItem[]) => void

  savings: { susg: number; susgUsd: number; usg: number; usgUsd: number; apy: number }

  // Markets with something to claim, biggest first. undefined while loading
  claims: ClaimData[] | undefined
  haveClaimsFailed: boolean
  // Decimals of each reward token, by symbol
  rewardDecimals: Record<string, number>
  isClaiming: boolean
  claim: (markets: ClaimData[]) => Promise<boolean>

  totals: {
    assetsUsd: number
    // Includes the loans on Morpho
    debtUsd: number
    netUsd: number
    claimableUsd: number | undefined
    yearlyUsd: number | undefined
    products: PortfolioProduct[]
  }
}

const USGPortfolioContext = createContext<USGPortfolioContextValues | undefined>(undefined)

const sum = (values: (number | undefined)[]) =>
  values.some((v) => v === undefined) ? undefined : values.reduce<number>((total, value) => total + (value as number), 0)

export const USGPortfolioProvider = ({ children }: { children: ReactNode }) => {
  const { sUSGCurrentAPY } = useRootContext()
  const { USGsUSGMetrics, marketAprs } = useUSGContext()
  const { currentAddress, isWalletContextLoaded, walletClient } = useWalletConnexionContext()

  const account = isWalletContextLoaded && currentAddress !== zeroAddress ? currentAddress : undefined

  const markets = useWalletSource(account, getUSGMarketsData)
  const claimSource = useWalletSource(account, loadClaims)
  const liquidity = useWalletSource(account, loadLiquidity)

  const [opportunities, setOpportunities] = useState<AprOpportunityItem[]>()
  const [isClaiming, setIsClaiming] = useState(false)

  const claims = useMemo(() => {
    if (!claimSource.data) return undefined
    const { claimerInfos, rewardsInfo } = claimSource.data
    return transformClaimOnChainData(claimerInfos, rewardsInfo, marketAprs)
  }, [claimSource.data, marketAprs])

  const rewardDecimals = useMemo(
    () => Object.fromEntries((claimSource.data?.claimerInfos ?? []).flatMap((c) => c.claimableTokens.map((t) => [t.symbol, Number(t.decimals)]))),
    [claimSource.data]
  )

  const borrowPositions = useMemo(() => (markets.data ? toBorrowPositions(markets.data, marketAprs, claims ?? []) : []), [markets.data, marketAprs, claims])

  const usgPrice = markets.data ? Number(formatEther(markets.data.USGPrice)) : 0

  const savings = useMemo(() => {
    const usg = Number(formatEther(USGsUSGMetrics?.USGBalance ?? 0n))
    const susg = Number(formatEther(USGsUSGMetrics?.sUSGBalance ?? 0n))
    return {
      usg,
      usgUsd: usg * Number(formatEther(USGsUSGMetrics?.USGPrice ?? 0n)),
      susg,
      // sUSGPrice is already in USD, see getSwapAssetPrice and the Savings page
      susgUsd: susg * Number(formatEther(USGsUSGMetrics?.sUSGPrice ?? 0n)),
      apy: sUSGCurrentAPY,
    }
  }, [USGsUSGMetrics, sUSGCurrentAPY])

  const totals = useMemo(() => {
    const lps = liquidity.data ?? []

    const products: PortfolioProduct[] = [
      {
        key: "collateral",
        label: "Market collateral",
        valueUsd: borrowPositions.reduce((total, p) => total + p.collateralUsd, 0),
        yearlyUsd: sum(borrowPositions.map(getBorrowYearlyUsd)),
      },
      {
        key: "liquidity",
        label: "Liquidity",
        valueUsd: lps.reduce((total, p) => total + p.valueUsd, 0),
        // A position that the Yields page does not list has no known rate and counts for 0
        yearlyUsd: lps.length === 0 ? 0 : opportunities && sum(lps.map((p) => (p.valueUsd * (findOpportunity(p, opportunities)?.currentAPR ?? 0)) / 100)),
      },
      {
        key: "savings",
        label: "Savings",
        valueUsd: savings.susgUsd,
        yearlyUsd: savings.susgUsd === 0 ? 0 : savings.apy ? (savings.susgUsd * savings.apy) / 100 : undefined,
      },
      { key: "wallet", label: "USG in wallet", valueUsd: savings.usgUsd, yearlyUsd: 0 },
    ]

    const assetsUsd = products.reduce((total, p) => total + p.valueUsd, 0)
    const debtUsd = borrowPositions.reduce((total, p) => total + p.debt * usgPrice, 0) + lps.reduce((total, p) => total + (p.loan?.amount ?? 0), 0)

    return {
      assetsUsd,
      debtUsd,
      netUsd: assetsUsd - debtUsd,
      claimableUsd: claims?.reduce((total, c) => total + (Number(c.totalClaimableValue) || 0), 0),
      yearlyUsd: sum(products.map((p) => p.yearlyUsd)),
      products: products.filter((p) => p.valueUsd > 0),
    }
  }, [borrowPositions, liquidity.data, opportunities, savings, usgPrice, claims])

  /** Same transactions as the Claim page. Only the rewards are read again afterwards: a claim changes nothing else. */
  const claim = async (selected: ClaimData[]) => {
    if (!walletClient || selected.length === 0) return false
    const addresses = selected.map((m) => m.marketAddress)
    const rewardTokens = new Set(selected.flatMap((m) => m.claimable.map((r) => r.symbol)))

    setIsClaiming(true)
    try {
      const tx = addresses.length === 1 ? doSimpleClaim(addresses[0], walletClient) : doMultiClaim(addresses, rewardTokens.size, walletClient)
      await toastTx(
        tx.then((isSuccess) => {
          if (!isSuccess) throw new Error("Transaction reverted")
        }),
        {
          pending: { type: "Pending Transaction", content: "Blockchain transaction in progress..." },
          success: () => ({ type: "Success", content: "Rewards claimed." }),
          error: (err) => ({
            type: "Error",
            content: matchBlockChainErrors(err instanceof Error ? err.message : String(err)) || "Unable to proceed with the transaction.",
          }),
        }
      )
      claimSource.reload()
      return true
    } catch (e) {
      console.error(e)
      return false
    } finally {
      setIsClaiming(false)
    }
  }

  const { reload: reloadMarkets } = markets
  const { reload: reloadClaims } = claimSource
  const { failed: haveClaimsFailed } = claimSource
  const retry = useCallback(() => {
    reloadMarkets()
    if (haveClaimsFailed) reloadClaims()
  }, [reloadMarkets, reloadClaims, haveClaimsFailed])

  const contextValue: USGPortfolioContextValues = {
    isDisconnected: isWalletContextLoaded && !account,
    isLoading: !isWalletContextLoaded || (!!account && !markets.failed && !markets.data),
    areTotalsReady: !!markets.data && !!USGsUSGMetrics && (!!liquidity.data || liquidity.failed),
    hasFailed: markets.failed,
    retry,
    usgPrice,
    borrowPositions,
    liquidityPositions: liquidity.data,
    hasLiquidityFailed: liquidity.failed,
    retryLiquidity: liquidity.reload,
    opportunities,
    setOpportunities,
    savings,
    claims,
    haveClaimsFailed,
    rewardDecimals,
    isClaiming,
    claim,
    totals,
  }

  return <USGPortfolioContext.Provider value={contextValue}>{children}</USGPortfolioContext.Provider>
}

export const useUSGPortfolioContext = () => {
  const context = useContext(USGPortfolioContext)
  if (!context) {
    throw new Error("useUSGPortfolioContext must be used within a USGPortfolioProvider")
  }
  return context
}
