"use client"

import { useMemo, useState } from "react"
import { formatUnits } from "viem"
import { Check, X } from "lucide-react"
import * as DialogPrimitive from "@radix-ui/react-dialog"
import { cn } from "@/lib/utils"
import { Roll } from "@/v2/ui/roll"
import { Button } from "@/components/design_system/inputs/button"
import { TokenImage } from "@/components/design_system/structure/token_image"
import { ClaimData } from "@/components/products/usg/usg_type"
import { useUSGPortfolioContext } from "@/components/products/usg/portfolio/usg_portfolio_context"
import { useWalletConnexionContext } from "@/components/products/wallet/wallet_connexion_context"
import { amount, usd } from "./ui"

const valueOf = (c: ClaimData) => Number(c.totalClaimableValue) || 0

/** `preselected`: the market the dialog was opened from, or every market. null closes it. */
export function ClaimDialog({ preselected, onClose }: { preselected: ClaimData[] | null; onClose: () => void }) {
  const { isClaiming } = useUSGPortfolioContext()
  return (
    <DialogPrimitive.Root open={!!preselected} onOpenChange={(open) => !open && !isClaiming && onClose()}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[2px] data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
        <DialogPrimitive.Content
          aria-describedby={undefined}
          className="fixed z-50 flex flex-col overflow-hidden border border-white/10 bg-raised font-sans text-white shadow-pop outline-none data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 max-md:inset-x-0 max-md:bottom-0 max-md:max-h-[92dvh] max-md:rounded-t-[20px] max-md:border-x-0 max-md:border-b-0 max-md:pb-[env(safe-area-inset-bottom)] max-md:duration-300 max-md:data-[state=closed]:slide-out-to-bottom max-md:data-[state=open]:slide-in-from-bottom md:left-1/2 md:top-[12vh] md:max-h-[76vh] md:w-[480px] md:max-w-[calc(100vw-2rem)] md:-translate-x-1/2 md:rounded-2xl"
        >
          {preselected && <Content preselected={preselected} onClose={onClose} />}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  )
}

// Mounted on open: the selection starts from what the dialog was opened with
function Content({ preselected, onClose }: { preselected: ClaimData[]; onClose: () => void }) {
  const { claims = [], rewardDecimals, claim, isClaiming } = useUSGPortfolioContext()
  const { isWellConnected, connect } = useWalletConnexionContext()
  const [selected, setSelected] = useState(() => new Set(preselected.map((c) => c.marketAddress)))

  const chosen = claims.filter((c) => selected.has(c.marketAddress))
  const total = chosen.reduce((s, c) => s + valueOf(c), 0)

  // every token stays listed, only its amount changes: nothing moves when a market is (un)ticked
  const rewards = useMemo(() => {
    const totals = new Map<string, { all: number; chosen: number }>()
    claims.forEach((c) =>
      c.claimable.forEach((r) => {
        const value = Number(r.valueInUsd) || 0
        const t = totals.get(r.symbol) ?? { all: 0, chosen: 0 }
        totals.set(r.symbol, { all: t.all + value, chosen: t.chosen + (selected.has(c.marketAddress) ? value : 0) })
      })
    )
    return [...totals].sort((a, b) => b[1].all - a[1].all)
  }, [claims, selected])

  const toggle = (c: ClaimData) =>
    setSelected((prev) => {
      const next = new Set(prev)
      if (!next.delete(c.marketAddress)) next.add(c.marketAddress)
      return next
    })

  return (
    <>
      <div className="flex items-start justify-between gap-4 px-5 pt-5">
        <div>
          <DialogPrimitive.Title className="text-[15px] font-semibold">Claim rewards</DialogPrimitive.Title>
          <Roll className="mt-2 text-[32px] font-light leading-9 tracking-[-0.02em]" value={usd(total)} />
        </div>
        <DialogPrimitive.Close aria-label="Close" disabled={isClaiming} className="-mr-1 rounded-md p-1 text-ink-3 transition-colors hover:text-white">
          <X className="h-4 w-4" strokeWidth={2} />
        </DialogPrimitive.Close>
      </div>

      <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 px-5">
        {rewards.map(([token, value]) => (
          <span key={token} className={cn("flex items-center gap-1.5 text-[13px] tabular-nums transition-opacity", value.chosen === 0 && "opacity-40")}>
            <TokenImage token={token} size={16} className="h-4 w-4 object-contain" />
            {token} <span className="text-ink-2">{usd(value.chosen)}</span>
          </span>
        ))}
      </div>

      <div className="v2-scroll mt-4 min-h-0 overflow-y-auto border-y border-divider px-2 py-1">
        {claims.map((c) => {
          const isOn = selected.has(c.marketAddress)
          return (
            <button
              key={c.marketAddress}
              type="button"
              role="checkbox"
              aria-checked={isOn}
              disabled={isClaiming}
              onClick={() => toggle(c)}
              className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left transition-colors hover:bg-white/[0.04]"
            >
              <span
                className={cn(
                  "grid h-5 w-5 shrink-0 place-items-center rounded-md border transition-colors",
                  isOn ? "border-transparent bg-action-fill" : "border-white/20"
                )}
              >
                {isOn && <Check className="h-3.5 w-3.5 text-on-fill" strokeWidth={2.5} />}
              </span>
              <TokenImage token={c.logoKey} size={32} className="h-7 w-auto shrink-0" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[14px] font-semibold">{c.marketName}</span>
                <span className="block truncate text-xs tabular-nums text-ink-3">
                  {c.claimable.map((r) => `${amount(Number(formatUnits(BigInt(r.amount), rewardDecimals[r.symbol] ?? 18)))} ${r.symbol}`).join(" · ")}
                </span>
              </span>
              <span className="text-[14px] tabular-nums">{usd(valueOf(c))}</span>
            </button>
          )
        })}
      </div>

      <div className="p-5">
        {isWellConnected ? (
          <Button
            label={chosen.length ? `Claim ${chosen.length} ${chosen.length > 1 ? "markets" : "market"}` : "Pick a market"}
            hasLoadingState
            isLoading={isClaiming}
            state={isClaiming || chosen.length === 0 ? "disabled" : "active"}
            onClick={async () => {
              if (await claim(chosen)) onClose()
            }}
          />
        ) : (
          <Button label="Connect wallet" onClick={connect} />
        )}
      </div>
    </>
  )
}
