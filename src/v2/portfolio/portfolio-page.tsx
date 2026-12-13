"use client"

import Link from "next/link"
import { ReactNode, useState } from "react"
import { TriangleAlert } from "lucide-react"
import { cn } from "@/lib/utils"
import { TERMS, Term } from "@/v2/ui/term"
import { HEALTH_AT_RISK } from "@/v2/markets/positions"
import { ClaimData } from "@/components/products/usg/usg_type"
import { YieldRates } from "@/components/products/usg/portfolio/yield_rates"
import { SlidingTabs } from "@/components/products/usg/airdrop/tasks/components/SlidingTabs"
import { BorrowPosition } from "@/components/products/usg/portfolio/usg_portfolio_type"
import { ProductKey, useUSGPortfolioContext } from "@/components/products/usg/portfolio/usg_portfolio_context"
import { useWalletConnexionContext } from "@/components/products/wallet/wallet_connexion_context"
import { BorrowTable } from "./borrow-table"
import { ClaimDialog } from "./claim-dialog"
import { LiquidityTable, SavingsTable } from "./other-tables"
import { Products } from "./products"
import { Message, pct, primaryClass, secondaryClass, Skeleton, Stat, usd } from "./ui"

const TABS = ["Markets", "Liquidity", "Savings"]

/** Everything the wallet has on Tangent: totals, then each kind of position. Data and claims come from USGPortfolioContext. */
export function PortfolioPageV2() {
  const { isDisconnected, isLoading, hasFailed, retry, areTotalsReady, borrowPositions, claims, haveClaimsFailed, totals } = useUSGPortfolioContext()
  const { connect } = useWalletConnexionContext()
  const [pickedTab, setTab] = useState<string>()
  const [claiming, setClaiming] = useState<ClaimData[] | null>(null)

  // until a tab is picked, the first one that has something in it
  const has = (key: ProductKey) => totals.products.some((p) => p.key === key)
  let tab = pickedTab ?? TABS[0]
  if (!pickedTab && areTotalsReady && borrowPositions.length === 0) {
    if (has("liquidity")) tab = "Liquidity"
    else if (has("savings") || has("wallet")) tab = "Savings"
  }

  // without a market position, wait for the other products before saying that there is nothing
  const isFindingTab = isLoading || (!pickedTab && !areTotalsReady && borrowPositions.length === 0)

  const byHealth = borrowPositions.filter((p) => p.health).sort((a, b) => a.health!.health - b.health!.health)
  const lowest: BorrowPosition | undefined = byHealth[0]
  const atRisk = byHealth.filter((p) => p.health!.health < HEALTH_AT_RISK)
  const borrowing = borrowPositions.filter((p) => p.debt > 0).length

  let debtSub = "No loan"
  if (borrowing > 0) debtSub = `On ${borrowing} ${borrowing > 1 ? "markets" : "market"}`
  else if (totals.debtUsd > 0) debtSub = "On Morpho"

  let claimSub: ReactNode = undefined
  if (claims?.length) claimSub = `On ${claims.length} ${claims.length > 1 ? "markets" : "market"}`
  else if (claims) claimSub = "Nothing to claim"
  else if (haveClaimsFailed) claimSub = "Did not load"

  return (
    <div className="w-full pb-20 pt-2 font-sans">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
        <div>
          <h1 className="text-[32px] font-semibold tracking-[-0.02em]">Portfolio</h1>
          <p className="mt-1 text-[14px] text-ink-2">Your collateral, debt, liquidity and savings in one place.</p>
        </div>
        {!!claims?.length && (
          <button
            type="button"
            onClick={() => setClaiming(claims)}
            className={cn(primaryClass, "h-11 justify-center rounded-[10px] text-[14px] max-sm:w-full")}
          >
            Claim {usd(totals.claimableUsd)}
          </button>
        )}
      </div>

      {isDisconnected || hasFailed ? (
        <div className="mt-8 rounded-2xl border border-hairline bg-surface">
          {isDisconnected ? (
            <Message title="Connect your wallet" text="See what you own, what you owe and the rewards waiting on your positions.">
              <button type="button" onClick={connect} className={primaryClass}>
                Connect wallet
              </button>
            </Message>
          ) : (
            <Message title="Your positions did not load" text="The network did not answer. Your funds are not affected.">
              <button type="button" onClick={retry} className={secondaryClass}>
                Try again
              </button>
            </Message>
          )}
        </div>
      ) : (
        <>
          {atRisk.length > 0 && <RiskAlert atRisk={atRisk} />}

          <div className="v2-kpis mt-8 flex flex-wrap items-stretch gap-y-4">
            <Stat
              hero
              label={<Term info="Collateral, liquidity, savings and USG in your wallet, minus your debt at the current USG price.">Net value</Term>}
              value={usd(totals.netUsd)}
              sub={areTotalsReady ? `${usd(totals.assetsUsd)} in assets` : "Reading your positions"}
              loading={!areTotalsReady}
            />
            <Stat label="Debt" value={usd(totals.debtUsd)} sub={areTotalsReady ? debtSub : undefined} loading={!areTotalsReady} />
            <Stat
              label={<Term info={TERMS.health}>Lowest health</Term>}
              value={lowest?.health?.label ?? "-"}
              sub={lowest?.name ?? (isLoading ? undefined : "No loan to watch")}
              loading={isLoading}
            />
            <Stat
              label={<Term info="Rewards and yield minus interest over a year, at today's rates.">Est. per year</Term>}
              value={usd(totals.yearlyUsd)}
              sub={
                areTotalsReady && totals.yearlyUsd !== undefined && totals.netUsd > 0
                  ? `${pct((totals.yearlyUsd / totals.netUsd) * 100)} of net value`
                  : undefined
              }
              loading={!areTotalsReady || totals.yearlyUsd === undefined}
            />
            <Stat label="Claimable" value={usd(totals.claimableUsd)} sub={claimSub} loading={!claims && !haveClaimsFailed} />
          </div>

          {/* same height as two products: the positions below do not jump when the totals arrive */}
          {!areTotalsReady && <div className="v2-shimmer mt-10 h-[258px] rounded-2xl" />}
          {areTotalsReady && totals.assetsUsd > 0 && <Products products={totals.products} assetsUsd={totals.assetsUsd} yearlyUsd={totals.yearlyUsd} />}

          <h2 className="sr-only">Positions</h2>
          <SlidingTabs className="mt-10" labels={TABS} value={tab} onSwitchTab={setTab} />
          <div id={`panel-${tab}`} role="tabpanel" aria-label={tab} className="mt-4 overflow-x-auto rounded-2xl border border-hairline bg-surface">
            {tab === "Markets" && (isFindingTab ? <Skeleton /> : <BorrowTable onClaim={(market) => setClaiming([market])} />)}
            {tab === "Liquidity" && <LiquidityTable />}
            {tab === "Savings" && <SavingsTable />}
          </div>

          <YieldRates />
        </>
      )}
      <ClaimDialog preselected={claiming} onClose={() => setClaiming(null)} />
    </div>
  )
}

function RiskAlert({ atRisk }: { atRisk: BorrowPosition[] }) {
  return (
    <div role="status" className="mt-6 flex gap-3 rounded-2xl border border-hairline bg-white/[0.04] p-4">
      <TriangleAlert className="mt-0.5 h-5 w-5 shrink-0 text-warning" strokeWidth={2} />
      <div className="min-w-0">
        <div className="text-[14px] font-semibold">
          {atRisk.length} {atRisk.length > 1 ? "positions" : "position"} near liquidation
        </div>
        <div className="mt-0.5 text-[13px] text-ink-2">
          {atRisk.map((p, i) => (
            <span key={p.marketAddress}>
              {i > 0 && " · "}
              <Link href={`/${p.marketAddress}/deposit-borrow`} className="underline decoration-white/25 underline-offset-4 hover:text-white">
                {p.name}
              </Link>
              , health {p.health!.label}
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}
