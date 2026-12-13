"use client"

import Link from "next/link"
import { ReactNode } from "react"
import { ArrowUpRight, ChevronRight } from "lucide-react"
import { cn } from "@/lib/utils"
import { AprHover } from "@/v2/ui/apr-hover"
import { protocolConfig, ProtocolName } from "@/components/products/usg/earn/usg_earn_controller"
import { TokenImage } from "@/components/design_system/structure/token_image"
import { LiquidityPosition } from "@/components/products/usg/portfolio/usg_portfolio_type"
import { findOpportunity } from "@/components/products/usg/portfolio/usg_portfolio_controller"
import { useUSGPortfolioContext } from "@/components/products/usg/portfolio/usg_portfolio_context"
import { amount, Message, pct, primaryClass, secondaryClass, Skeleton, Two, usd } from "./ui"

const GRID = "grid grid-cols-[minmax(0,1fr)_auto_16px] gap-4 px-4 md:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_20px]"
const ROW = cn(GRID, "group items-center border-b border-white/[0.06] py-4 transition-colors last:border-b-0 hover:bg-white/[0.035]")

function Head({ labels }: { labels: string[] }) {
  return (
    <div className={cn(GRID, "hidden pb-2 pt-4 text-xs text-ink-3 md:grid")}>
      {labels.map((l) => (
        <span key={l}>{l}</span>
      ))}
      <span />
    </div>
  )
}

function Asset({ logo, name, sub }: { logo: string; name: string; sub: ReactNode }) {
  return (
    <span className="flex min-w-0 items-center gap-3">
      <TokenImage token={logo} size={48} className="h-9 w-auto shrink-0" />
      <span className="min-w-0">
        <span className="block truncate text-[14px] font-semibold leading-5">{name}</span>
        <span className="mt-1 flex items-center gap-1 text-xs leading-4 text-ink-3">{sub}</span>
      </span>
    </span>
  )
}

// ---------------------------
// LIQUIDITY
// ---------------------------
/** Pendle assets end with their maturity: "PT sUSG 26/11/26". */
const hasMatured = (asset: string) => {
  const [, day, month, year] = asset.match(/(\d+)\/(\d+)\/(\d+)$/) ?? []
  return !!year && Date.UTC(2000 + Number(year), Number(month) - 1, Number(day)) < Date.now()
}
const howItIsHeld = (p: LiquidityPosition) => {
  if (p.protocol === "Morpho") return "Collateral on Morpho"
  if (p.protocol === "Pendle") return hasMatured(p.asset) ? "Pendle, matured" : "Pendle"
  return p.staked ? `Staked on ${p.protocol}` : `${p.protocol}, not staked`
}
const isSingleToken = (p: LiquidityPosition) => p.protocol === "Morpho" || p.protocol === "Pendle"

export function LiquidityTable() {
  const { liquidityPositions, opportunities, hasLiquidityFailed, retryLiquidity } = useUSGPortfolioContext()

  if (hasLiquidityFailed)
    return (
      <Message title="Liquidity positions did not load" text="Your other numbers are up to date, but they do not include these positions.">
        <button type="button" onClick={retryLiquidity} className={secondaryClass}>
          Try again
        </button>
      </Message>
    )
  if (!liquidityPositions) return <Skeleton />
  if (liquidityPositions.length === 0)
    return (
      <Message title="No liquidity position" text="USG and sUSG earn in Curve, Convex, Stake DAO, Pendle and Morpho pools.">
        <Link href="/earn" className={primaryClass}>
          Explore yields
        </Link>
      </Message>
    )

  return (
    <>
      <Head labels={["Position", "Value", "Amount", "vAPR"]} />
      {liquidityPositions.map((p) => {
        const rate = opportunities && findOpportunity(p, opportunities)
        const protocolLogo = protocolConfig[p.protocol as ProtocolName]
        const logo = isSingleToken(p) ? "sUSG" : p.asset
        const name = p.asset.replace("MARKET", "LP").replaceAll("-", "/")
        return (
          <a key={p.id} href={p.url} target="_blank" rel="noopener noreferrer" className={ROW}>
            <Asset
              logo={logo}
              name={name}
              sub={
                <>
                  {protocolLogo && <TokenImage token={protocolLogo} size={12} className="h-3 w-3" />}
                  <span className="truncate">{howItIsHeld(p)}</span>
                </>
              }
            />
            <Two
              className="text-right md:text-left"
              top={usd(p.valueUsd)}
              sub={
                <>
                  {/* phones have no vAPR column */}
                  {rate?.currentAPR !== undefined && <span className="md:hidden">{pct(rate.currentAPR)} vAPR</span>}
                  {p.loan && `Loan ${amount(p.loan.amount)} ${p.loan.symbol}`}
                </>
              }
            />
            <Two className="hidden md:block" top={amount(p.amount)} sub={isSingleToken(p) ? undefined : "LP tokens"} />
            <span className="hidden md:block">
              {!opportunities && <span className="v2-shimmer block h-5 w-16 rounded" />}
              {opportunities && !rate && <Two top="-" sub="No published rate" />}
              {rate && (
                <AprHover
                  name={name}
                  logoKey={logo}
                  current={rate.currentAPR}
                  projected={rate.projectedAPR}
                  currentDetails={rate.currentAPRDetails}
                  projectedDetails={rate.projectedAPRDetails}
                />
              )}
            </span>
            <ArrowUpRight className="h-4 w-4 text-ink-3 transition-colors group-hover:text-white" strokeWidth={1.75} />
          </a>
        )
      })}
    </>
  )
}

// ---------------------------
// SAVINGS
// ---------------------------
export function SavingsTable() {
  const { savings } = useUSGPortfolioContext()
  const { susg, susgUsd, usg, usgUsd, apy } = savings

  if (susgUsd + usgUsd < 0.01)
    return (
      <Message title="No savings yet" text={`Stake USG to receive sUSG and earn ${apy ? `${pct(apy)} APY` : "yield"}, paid by the borrowers.`}>
        <Link href="/stake/sUSG" className={primaryClass}>
          Open Savings
        </Link>
      </Message>
    )

  return (
    <>
      <Head labels={["Asset", "Value", "Balance", "APY"]} />
      {susgUsd >= 0.01 && (
        <SavingsRow logo="sUSG" name="sUSG" sub="Savings account" value={susgUsd} balance={susg} rate={apy ? pct(apy) : "-"} rateSub="7 days trailing" />
      )}
      {usgUsd >= 0.01 && (
        <SavingsRow logo="USG" name="USG" sub="In your wallet" value={usgUsd} balance={usg} rate="-" rateSub={apy ? `${pct(apy)} if staked` : "Not staked"} />
      )}
    </>
  )
}

function SavingsRow(r: { logo: string; name: string; sub: string; value: number; balance: number; rate: string; rateSub: string }) {
  return (
    <Link href="/stake/sUSG" className={ROW}>
      <Asset logo={r.logo} name={r.name} sub={r.sub} />
      <Two className="text-right md:text-left" top={usd(r.value)} sub={<span className="md:hidden">{r.rate === "-" ? r.rateSub : `${r.rate} APY`}</span>} />
      <Two className="hidden md:block" top={amount(r.balance)} sub={r.name} />
      <Two className="hidden md:block" top={r.rate} sub={r.rateSub} />
      <ChevronRight className="h-4 w-4 text-ink-3 transition-colors group-hover:text-white" strokeWidth={1.75} />
    </Link>
  )
}
