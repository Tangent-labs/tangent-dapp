"use client"

import Link from "next/link"
import { ReactNode, useMemo, useState } from "react"
import { AnimatePresence, motion } from "framer-motion"
import { ChevronDown, TriangleAlert } from "lucide-react"
import { cn } from "@/lib/utils"
import { AprHover } from "@/v2/ui/apr-hover"
import { Term, TERMS } from "@/v2/ui/term"
import { VENUE } from "@/v2/ui/venue"
import { SortHead } from "@/v2/markets/market-list"
import { HEALTH_AT_RISK } from "@/v2/markets/positions"
import { TokenImage } from "@/components/design_system/structure/token_image"
import { ClaimData } from "@/components/products/usg/usg_type"
import { BorrowPosition } from "@/components/products/usg/portfolio/usg_portfolio_type"
import { useUSGPortfolioContext } from "@/components/products/usg/portfolio/usg_portfolio_context"
import { computeVaprCurve, getVaprAtPrice, loadSimulation } from "@/components/products/usg/portfolio/usg_portfolio_controller"
import { PositionCalculator } from "./position-calculator"
import { amount, Message, pct, primaryClass, secondaryClass, Two, usd } from "./ui"

// claimable has its own column from xl up, below it is in the detail of the row
const GRID =
  "grid grid-cols-[minmax(0,1fr)_auto_20px] gap-4 md:grid-cols-[minmax(0,1.85fr)_minmax(0,0.95fr)_minmax(0,1.08fr)_minmax(0,0.87fr)_minmax(0,0.9fr)_minmax(0,0.95fr)_20px] md:gap-3 xl:grid-cols-[minmax(0,2.1fr)_repeat(6,minmax(0,0.95fr))_20px] xl:gap-4"

const SORT: Record<string, (p: BorrowPosition) => number | string> = {
  collateral: (p) => p.name.toLowerCase(),
  deposited: (p) => p.collateralUsd,
  debt: (p) => p.debt,
  health: (p) => p.health?.health ?? Infinity,
  vapr: (p) => p.apr?.current ?? 0,
  claimable: (p) => Number(p.claim?.totalClaimableValue) || 0,
}

export function BorrowTable({ onClaim }: { onClaim: (market: ClaimData) => void }) {
  const { borrowPositions } = useUSGPortfolioContext()
  const [sort, setSort] = useState<{ key: string; dir: "asc" | "desc" }>({ key: "deposited", dir: "desc" })
  const [open, setOpen] = useState<string | null>(null)

  const rows = useMemo(() => {
    const value = SORT[sort.key]
    const direction = sort.dir === "asc" ? 1 : -1
    return [...borrowPositions].sort((a, b) => {
      const [va, vb] = [value(a), value(b)]
      return va === vb ? 0 : (va < vb ? -1 : 1) * direction
    })
  }, [borrowPositions, sort])

  // the lowest health and the names come first on the first click, the biggest amounts otherwise
  const toggleSort = (key: string) =>
    setSort((s) => (s.key === key ? { key, dir: s.dir === "asc" ? "desc" : "asc" } : { key, dir: key === "health" || key === "collateral" ? "asc" : "desc" }))

  if (rows.length === 0)
    return (
      <Message title="No position on the markets" text="Deposit a collateral to earn its rewards and borrow USG against it.">
        <Link href="/" className={primaryClass}>
          Explore markets
        </Link>
      </Message>
    )

  return (
    <div className="md:min-w-[680px]">
      <div className={cn(GRID, "hidden px-4 pb-2 pt-4 text-xs text-ink-3 md:grid")}>
        <SortHead k="collateral" sort={sort} onSort={toggleSort}>
          Collateral
        </SortHead>
        <SortHead k="deposited" sort={sort} onSort={toggleSort}>
          Deposited
        </SortHead>
        <SortHead k="debt" sort={sort} onSort={toggleSort}>
          Debt
        </SortHead>
        <SortHead k="health" sort={sort} onSort={toggleSort} info={TERMS.health}>
          Health
        </SortHead>
        <SortHead k="vapr" sort={sort} onSort={toggleSort} info={TERMS.vapr}>
          vAPR
        </SortHead>
        <Term info="Rewards minus interest, over your collateral, at the current USG price. Uses the simulation you saved in the vAPR calculator, if any.">
          Net vAPR
        </Term>
        <span className="hidden xl:block">
          <SortHead k="claimable" sort={sort} onSort={toggleSort}>
            Claimable
          </SortHead>
        </span>
        <span />
      </div>
      {rows.map((p) => (
        <Row
          key={p.marketAddress}
          p={p}
          isOpen={open === p.marketAddress}
          onToggle={() => setOpen((o) => (o === p.marketAddress ? null : p.marketAddress))}
          onClaim={onClaim}
        />
      ))}
    </div>
  )
}

function Row({ p, isOpen, onToggle, onClaim }: { p: BorrowPosition; isOpen: boolean; onToggle: () => void; onClaim: (market: ClaimData) => void }) {
  const { usgPrice, claims } = useUSGPortfolioContext()

  // `saved` drives the row, `draft` what is being typed in the calculator
  const [saved, setSaved] = useState(() => loadSimulation(p))
  const [draft, setDraft] = useState(saved)
  const net = useMemo(() => getVaprAtPrice(computeVaprCurve(p.row, p.marketAprs, saved), usgPrice), [p, saved, usgPrice])

  const atRisk = !!p.health && p.health.health < HEALTH_AT_RISK
  const venues = VENUE[p.marketType ?? ""] ?? []
  const claimable = claims ? Number(p.claim?.totalClaimableValue) || 0 : undefined
  const health = (
    <span className={cn("inline-flex items-center gap-1", atRisk && "text-warning")}>
      {atRisk && <TriangleAlert aria-label="Near liquidation" className="h-3.5 w-3.5" strokeWidth={2} />}
      {p.health?.label ?? "-"}
    </span>
  )
  const vapr = (
    <AprHover
      name={p.name}
      logoKey={p.logoKey}
      current={p.apr?.current}
      projected={p.apr?.projected}
      currentDetails={p.marketAprs?.currentAPR}
      projectedDetails={p.marketAprs?.projectedAPR}
      showProjected={!!p.apr}
    />
  )
  const netVapr = <span className={cn(net !== undefined && net < 0 && "text-negative")}>{pct(net)}</span>

  return (
    <div className={cn("border-b border-white/[0.06] transition-colors last:border-b-0", isOpen ? "bg-white/[0.02]" : "hover:bg-white/[0.035]")}>
      {/* the whole row toggles; the button carries the name and the state for keyboards and screen readers */}
      <div onClick={onToggle} className={cn(GRID, "cursor-pointer items-center px-4 py-4")}>
        <button type="button" aria-expanded={isOpen} className="flex min-w-0 items-center gap-3 text-left md:gap-2.5 xl:gap-3">
          <TokenImage token={p.logoKey} size={48} className="h-9 w-auto shrink-0 md:h-7 xl:h-9" />
          <span className="min-w-0">
            <span className="block truncate text-[14px] font-semibold leading-5">{p.name}</span>
            {/* the logos say it, the names only join on wide screens; one line high, so a name that does not fit wraps out of sight */}
            <span className="mt-1 flex h-4 min-w-0 flex-wrap items-center overflow-hidden text-xs leading-4 text-ink-3">
              <span className="flex h-4 shrink-0 items-center gap-1" title={venues.map(([, label]) => label).join(", ")}>
                {venues.map(([logo]) => (
                  <TokenImage key={logo} token={logo} size={12} className="h-3 w-3 object-contain" />
                ))}
                <span className="ml-0.5">{p.kind}</span>
              </span>
              <span className="hidden h-4 whitespace-pre 2xl:block">{venues.map(([, label]) => ` · ${label}`)}</span>
            </span>
          </span>
        </button>
        <Two
          className="text-right md:text-left"
          top={usd(p.collateralUsd)}
          sub={
            <>
              <span className="md:hidden">Health {health}</span>
              <span className="hidden md:inline">LTV {pct(p.ltv)}</span>
            </>
          }
        />
        <Two className="hidden md:block" top={p.debt > 0 ? `${amount(p.debt)} USG` : "-"} sub={p.debt > 0 ? `at ${pct(p.borrowApy)} APY` : "No debt"} />
        <Two className="hidden md:block" top={health} sub={p.health ? `Liq. LTV ${p.liquidationLtv.toFixed(0)}%` : undefined} />
        <span className="hidden min-w-0 md:block">{vapr}</span>
        <Two className="hidden md:block" top={netVapr} sub={saved.isSaved ? "Simulated" : "After interest"} />
        <Two className="hidden xl:block" top={usd(claimable)} sub={claimable ? p.claim?.claimable.map((r) => r.symbol).join(", ") : undefined} />
        <ChevronDown className={cn("h-4 w-4 text-ink-3 transition-transform duration-200", isOpen && "rotate-180")} strokeWidth={1.75} />
      </div>

      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ height: { type: "spring", visualDuration: 0.3, bounce: 0.05 }, opacity: { duration: 0.18 } }}
            className="overflow-hidden"
          >
            <div className="space-y-4 px-4 pb-4">
              {/* phones: the columns the row has no room for */}
              <div className="grid grid-cols-2 gap-x-4 gap-y-3 border-t border-divider pt-4 md:hidden">
                <Fact label="Debt">{p.debt > 0 ? `${amount(p.debt)} USG` : "-"}</Fact>
                <Fact label="LTV">{pct(p.ltv)}</Fact>
                <Fact label="Borrow APY">{pct(p.borrowApy)}</Fact>
                <Fact label="vAPR">{vapr}</Fact>
                <Fact label="Net vAPR">{netVapr}</Fact>
                <Fact label="Claimable">{usd(claimable)}</Fact>
              </div>
              <div className="flex flex-wrap items-center gap-x-6 gap-y-3 border-divider text-[13px] text-ink-2 md:border-t md:pt-4">
                <p>
                  {!p.health
                    ? `You can borrow up to ${p.maxLtv.toFixed(0)}% of this collateral in USG.`
                    : p.health.health > 1
                      ? `Your collateral can lose ${((1 - 1 / p.health.health) * 100).toFixed(1)}% of its value before liquidation, at ${p.liquidationLtv.toFixed(0)}% LTV.`
                      : "This position can be liquidated now."}
                </p>
                <span className="flex gap-2 md:ml-auto">
                  {!!p.claim && (
                    <button type="button" onClick={() => onClaim(p.claim!)} className={secondaryClass}>
                      Claim {usd(claimable)}
                    </button>
                  )}
                  <Link href={`/${p.marketAddress}/deposit-borrow`} className={primaryClass}>
                    Manage
                  </Link>
                </span>
              </div>
              <PositionCalculator
                position={p}
                usgPrice={usgPrice}
                simulation={draft}
                onChange={(change) => setDraft((d) => ({ ...d, ...change }))}
                onSaved={() => setSaved({ ...draft, isSaved: true })}
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <div className="text-xs text-ink-3">{label}</div>
      <div className="mt-1 text-[15px] tabular-nums">{children}</div>
    </div>
  )
}
