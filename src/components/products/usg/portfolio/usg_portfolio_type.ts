import { Address } from "viem"
import { AssetDataPriced } from "@/types"
import { PositionHealth } from "@/v2/markets/positions"
import { ChainViewMarketRow, ClaimData, ClaimerInfo, MarketAPRs, USGMarketType } from "../usg_type"

// Amounts are plain numbers in USD unless stated otherwise, rates are in % per year.

/** Markets with rewards to claim, and the price of those reward tokens. */
export type PortfolioClaims = { claimerInfos: ClaimerInfo[]; rewardsInfo: AssetDataPriced[] }

export type BorrowPosition = {
  marketAddress: Address
  name: string
  logoKey: string
  marketType: USGMarketType | undefined
  kind: "HEC" | "LEC" | "FIR"
  collateralUsd: number
  // In USG
  debt: number
  ltv: number
  maxLtv: number
  liquidationLtv: number
  // undefined when there is no debt
  health?: PositionHealth
  borrowApy: number
  // undefined until the APRs are loaded
  apr?: { current: number; projected?: number }
  claim?: ClaimData
  // Raw data of the market, for the vAPR calculator
  row: ChainViewMarketRow
  marketAprs?: MarketAPRs
}

/** USG / sUSG put to work outside Tangent: an LP token, a staked LP, a Pendle token, or collateral on Morpho. */
export type LiquidityPosition = {
  id: number
  asset: string
  protocol: string
  staked: boolean
  url: string
  amount: number
  valueUsd: number
  // Morpho only: what is borrowed against the collateral
  loan?: { symbol: string; amount: number }
}

export type VaprSimulation = {
  isLeveraged: boolean
  initialCollatAmount: number
  totalCollatAmount: number
  simulatedCollatAmount: number
  debtFarming: number
  debtVAPR: number
}
