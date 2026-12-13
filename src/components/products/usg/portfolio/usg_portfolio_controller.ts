"use client"

import { getPositionHealth } from "@/v2/markets/positions"
import { getPublicClient } from "@/services/service_rpc"
import { MORPHO_MARKETS } from "@tangent/defi-resources"
import { Address, formatEther, formatUnits, getAddress, Hex, parseEther } from "viem"
import { getTasks } from "../client_api"
import { USG_CONTRACT, USGMarkets } from "../usg_repository"
import { isFixedRateMarket } from "../list/usg_market_controller"
import { isMorphoTask } from "../airdrop/tasks/usg_tasks_controller"
import { getRewardTokensInfos, getUSGClaimOnChainData } from "../claim/usg_claim_controller"
import { computeHECvAPR, computeIR, computeVAPR, getBalances } from "../record/usg_record_controller"
import { AprOpportunityItem, ChainViewMarketList, ChainViewMarketRow, ClaimData, LpTask, MarketAPRs } from "../usg_type"
import { BorrowPosition, LiquidityPosition, PortfolioClaims, VaprSimulation } from "./usg_portfolio_type"

const sameAddress = (a?: string, b?: string) => !!a && !!b && a.toLowerCase() === b.toLowerCase()
const sumRates = (rates?: Record<string, number | undefined>) => Object.values(rates ?? {}).reduce<number>((sum, value) => sum + Number(value || 0), 0)

// ────────────────────────────────────────
//   LOADING: only what no global context already has
//   (the APRs and the sUSG metrics come from USGContext, the sUSG APY from RootContext)
// ────────────────────────────────────────

/** undefined when the view failed. The prices are only fetched when there is something to claim. */
export const loadClaims = async (account: Address): Promise<PortfolioClaims | undefined> => {
  const claimerInfos = await getUSGClaimOnChainData(account)
  if (!claimerInfos) return undefined

  const owed = claimerInfos.filter((market) => market.claimableTokens.some((token) => token.amount !== 0n))
  if (owed.length === 0) return { claimerInfos: [], rewardsInfo: [] }

  const rewardsInfo = await getRewardTokensInfos(owed)
  return rewardsInfo && { claimerInfos: owed, rewardsInfo }
}

const MIN_POSITION_USD = 0.1 // same threshold as the Tasks page

/**
 * USG and sUSG used in other protocols. The list of integrations and their prices come from the tasks API (cached, shared
 * with the Tasks page), the balances from one chain view. undefined when the list could not be loaded.
 */
export const loadLiquidity = async (account: Address): Promise<LiquidityPosition[] | undefined> => {
  const { lp } = await getTasks(account)
  if (lp.length === 0) return undefined

  const isWalletToken = (t: LpTask) => sameAddress(t.tokenAddress, USG_CONTRACT.USG) || sameAddress(t.tokenAddress, USG_CONTRACT.SUSG)
  // The API prices a YT like its underlying: it would show a value the token does not have
  const isYieldToken = (t: LpTask) => t.asset.startsWith("YT ")

  const integrations = lp.filter((t) => t.tokenAddress && !isWalletToken(t) && !isYieldToken(t))
  const tokens = integrations.filter((t) => !isMorphoTask(t))

  const [balances, morpho] = await Promise.all([
    getBalances(
      account,
      tokens.map((t) => t.tokenAddress)
    ),
    Promise.all(integrations.filter(isMorphoTask).map((t) => loadMorphoPosition(t, account))),
  ])
  if (!balances) return undefined

  return [...tokens.map((t, i) => toLiquidityPosition(t, Number(formatEther(balances[i])))), ...morpho.filter((p) => p !== undefined)]
    .filter((p) => p.valueUsd > MIN_POSITION_USD)
    .sort((a, b) => b.valueUsd - a.valueUsd)
}

const toLiquidityPosition = (task: LpTask, amount: number): LiquidityPosition => ({
  id: task.taskId,
  asset: task.asset,
  protocol: task.protocol === "StakeDAO" ? "Stake DAO" : task.protocol,
  staked: task.description.startsWith("Stake"),
  url: task.url,
  amount,
  valueUsd: amount * task.priceUSD,
})

const uint128 = (name: string) => ({ internalType: "uint128", name, type: "uint128" }) as const
const morphoAbi = [
  {
    inputs: [
      { internalType: "Id", name: "id", type: "bytes32" },
      { internalType: "address", name: "user", type: "address" },
    ],
    name: "position",
    outputs: [{ internalType: "uint256", name: "supplyShares", type: "uint256" }, uint128("borrowShares"), uint128("collateral")],
    stateMutability: "view",
    type: "function",
  },
  {
    inputs: [{ internalType: "Id", name: "id", type: "bytes32" }],
    name: "market",
    outputs: [
      uint128("totalSupplyAssets"),
      uint128("totalSupplyShares"),
      uint128("totalBorrowAssets"),
      uint128("totalBorrowShares"),
      uint128("lastUpdate"),
      uint128("fee"),
    ],
    stateMutability: "view",
    type: "function",
  },
] as const

/** Collateral and loan of the wallet on a Morpho market. Without the loan, a leveraged position would count as fully owned. */
const loadMorphoPosition = async (task: LpTask, account: Address): Promise<LiquidityPosition | undefined> => {
  const { singleton, ...markets } = MORPHO_MARKETS
  // The task's tokenAddress is the first 20 bytes of the market id (see getMorphoCollateral)
  const [pair, market] = Object.entries(markets).find(([, m]) => m.id.toLowerCase().startsWith(task.tokenAddress.toLowerCase())) ?? []
  if (!pair || !market) return undefined

  const contract = { address: getAddress(singleton), abi: morphoAbi }
  const [[, borrowShares, collateral], [, , totalBorrowAssets, totalBorrowShares]] = await Promise.all([
    getPublicClient().readContract({ ...contract, functionName: "position", args: [market.id as Hex, account] }),
    getPublicClient().readContract({ ...contract, functionName: "market", args: [market.id as Hex] }),
  ])

  // Morpho converts shares with one virtual asset and 1e6 virtual shares
  const loan = Number(formatEther((borrowShares * (totalBorrowAssets + 1n)) / (totalBorrowShares + 1_000_000n)))

  return { ...toLiquidityPosition(task, Number(formatEther(collateral))), loan: loan > 0 ? { symbol: pair.split("-")[1], amount: loan } : undefined }
}

// ────────────────────────────────────────
//   MAPPING
// ────────────────────────────────────────

const LTV_DENOMINATOR = 100_000
const toPercent = (ltv: bigint) => (Number(ltv) / LTV_DENOMINATOR) * 100

export const toBorrowPositions = (markets: ChainViewMarketList, marketAprs: MarketAPRs[], claims: ClaimData[]): BorrowPosition[] => {
  const usgPrice = Number(formatEther(markets.USGPrice))

  return markets.rowInfos
    .filter((row) => row.collateralInfos.positionCollateralUSDValue > 0n || row.debtInfos.userDebt > 0n)
    .flatMap((row) => {
      const market = USGMarkets.find((m) => sameAddress(m.marketAddress, row.marketAddress))
      if (!market) return []

      const aprs = marketAprs.find((m) => sameAddress(m.marketAddress, row.marketAddress))
      const collateralUsd = Number(formatEther(row.collateralInfos.positionCollateralUSDValue))
      const debt = Number(formatEther(row.debtInfos.userDebt))
      const { irParams, maxLTV, liquidationThreshold } = row.constants

      return {
        marketAddress: market.marketAddress,
        name: market.marketName,
        logoKey: market.logoKey,
        marketType: market.marketType,
        kind: isFixedRateMarket(irParams) ? ("FIR" as const) : irParams.isHEC ? ("HEC" as const) : ("LEC" as const),
        collateralUsd,
        debt,
        ltv: collateralUsd > 0 ? (debt / collateralUsd) * 100 : 0,
        maxLtv: toPercent(maxLTV),
        liquidationLtv: toPercent(liquidationThreshold),
        health: getPositionHealth(row, usgPrice),
        borrowApy: (Math.exp(Number(formatUnits(row.debtInfos.currentBorrowRate, 18))) - 1) * 100,
        apr: aprs && {
          current: sumRates(aprs.currentAPR),
          projected: market.marketType === "Pendle_PT" ? undefined : sumRates(aprs.projectedAPR),
        },
        claim: claims.find((c) => sameAddress(c.marketAddress, row.marketAddress)),
        row,
        marketAprs: aprs,
      }
    })
    .sort((a, b) => b.collateralUsd - a.collateralUsd)
}

/** What a borrow position earns in a year at today's rates: rewards of the collateral minus interest. Can be negative. */
export const getBorrowYearlyUsd = (p: BorrowPosition) => p.apr && (p.collateralUsd * p.apr.current - p.debt * p.borrowApy) / 100

/** Same pool on the Yields page. undefined when it is not listed there (Morpho) or has no rate. */
export const findOpportunity = (position: LiquidityPosition, opportunities: AprOpportunityItem[]) => {
  // "MARKET sUSG 26/11/26" is "LP sUSG" on the Yields page, "PT sUSG 26/11/26" is "PT sUSG"
  const asset = position.protocol === "Pendle" ? position.asset.replace("MARKET", "LP").replace(/ \d+\/\d+\/\d+$/, "") : position.asset

  return opportunities.find(
    (o) =>
      o.protocolName === position.protocol && o.asset === asset && (o.protocolName !== "Curve" || o.subLabel === (position.staked ? "(staked)" : "(unstaked)"))
  )
}

// ────────────────────────────────────────
//   vAPR CALCULATOR
//   Same formulas, prices and saved simulation as the calculator of the market page (usg_record_context, vapr_calculator),
//   so a position shows the same net vAPR on both pages
// ────────────────────────────────────────

const CURVE_MIN_PRICE = 0.9887
const CURVE_MAX_PRICE = 1.005
const CURVE_POINTS = 80

const simulationKey = (market: Address) => `vapr-calculator:${market.toLowerCase()}`

export const loadSimulation = (position: BorrowPosition): VaprSimulation & { isSaved: boolean } => {
  let saved: Partial<VaprSimulation> | null = null
  try {
    saved = JSON.parse(localStorage.getItem(simulationKey(position.marketAddress)) ?? "null")
  } catch {
    // unreadable storage: start from the position
  }
  return {
    isSaved: !!saved,
    isLeveraged: saved?.isLeveraged || false,
    initialCollatAmount: saved?.initialCollatAmount || 0,
    totalCollatAmount: saved?.totalCollatAmount || 0,
    simulatedCollatAmount: saved?.simulatedCollatAmount || position.collateralUsd,
    debtFarming: saved?.debtFarming || 0,
    debtVAPR: saved?.debtVAPR || 0,
  }
}

export const saveSimulation = (market: Address, s: VaprSimulation) => {
  const { isLeveraged, debtFarming, debtVAPR, initialCollatAmount, totalCollatAmount, simulatedCollatAmount } = s
  const amounts = isLeveraged ? { initialCollatAmount, totalCollatAmount } : { simulatedCollatAmount }
  localStorage.setItem(simulationKey(market), JSON.stringify({ isLeveraged, debtFarming, debtVAPR, ...amounts }))
}

export const computeVaprCurve = (row: ChainViewMarketRow, aprs: MarketAPRs | undefined, s: VaprSimulation) => {
  if (!aprs) return []

  const { irParams, rcParams } = row.constants
  const currentApr = sumRates(aprs.currentAPR)
  const debt =
    parseEther((s.isLeveraged ? s.totalCollatAmount - s.initialCollatAmount + s.debtFarming : s.debtFarming).toFixed(0)) || BigInt(row.debtInfos.userDebt)
  const collateral = parseEther(s.simulatedCollatAmount.toFixed(0)) || row.collateralInfos.positionCollateralUSDValue

  return Array.from({ length: CURVE_POINTS }, (_, i) => CURVE_MIN_PRICE + (i * (CURVE_MAX_PRICE - CURVE_MIN_PRICE)) / (CURVE_POINTS - 1))
    .map((price) => ({
      price: Number(price.toFixed(4)),
      vAPR: computeVAPR(
        irParams.isHEC
          ? computeHECvAPR(currentApr, aprs, price, rcParams, Number(row.debtInfos.currentRewardCut) / 100_000)
          : BigInt(Math.round(currentApr * 10 ** 18)) / 100n,
        collateral,
        debt,
        computeIR(BigInt(Math.round(price * 10 ** 18)), irParams),
        s.debtFarming,
        s.debtVAPR / 100,
        parseEther(s.totalCollatAmount.toFixed(0)),
        s.isLeveraged,
        s.initialCollatAmount
      ),
    }))
    .filter((point) => isFinite(point.vAPR))
}

export const getVaprAtPrice = (curve: { price: number; vAPR: number }[], usgPrice: number) =>
  curve.length ? curve.reduce((a, b) => (Math.abs(b.price - usgPrice) < Math.abs(a.price - usgPrice) ? b : a)).vAPR : undefined
