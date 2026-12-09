"use client"

import { SavingsProductsV2 } from "@/v2/stake/savings-products"

import { useEffect, useState } from "react"
import { formatUnits, zeroAddress } from "viem"
import { USGStakingInfo } from "../usg_type"
import { useUSGContext } from "../usg_context"
import { getYearnV3Metrics } from "./usg_stake_controller"
import { SAVINGS_VAULTS, SavingsVault } from "./savings_vaults"
import { useRootContext } from "@/components/products/root/root_context"
import { useWalletConnexionContext } from "@/components/products/wallet/wallet_connexion_context"

const VAULTS = Object.values(SAVINGS_VAULTS)

// value in USD of `amount` shares priced at `price` (both 18 decimals)
const toUsd = (amount?: bigint, price?: bigint) => Number(formatUnits(((amount ?? 0n) * (price ?? 0n)) / 10n ** 18n, 18))

export default function SavingsProducts() {
  const { currentAddress } = useWalletConnexionContext()
  const { USGsUSGMetrics } = useUSGContext()
  const { sUSGCurrentAPY } = useRootContext()
  const [yearnMetrics, setYearnMetrics] = useState<Partial<Record<SavingsVault["key"], USGStakingInfo>>>({})

  useEffect(() => {
    const yearnVaults = VAULTS.filter((v) => v.source === "Yearn V3")
    Promise.all(yearnVaults.map((v) => getYearnV3Metrics(currentAddress || zeroAddress, v.asset.address, v.share.address)))
      .then((metrics) => setYearnMetrics(Object.fromEntries(yearnVaults.map((v, i) => [v.key, metrics[i]]))))
      .catch((error) => console.error("Failed to load savings vaults metrics:", error))
  }, [currentAddress])

  const metricsOf = (vault: SavingsVault) => (vault.source === "Tangent" ? USGsUSGMetrics : yearnMetrics[vault.key])
  // ponytail: no APY backend for Yearn V3 vaults yet, shown as "-"
  const apyOf = (vault: SavingsVault) => (vault.hasData ? sUSGCurrentAPY : undefined)
  const tvlOf = (vault: SavingsVault) => toUsd(metricsOf(vault)?.sUSGSupply, metricsOf(vault)?.sUSGPrice)

  const totalTvl = VAULTS.reduce((sum, v) => sum + tvlOf(v), 0)
  const bestApy = Math.max(0, ...VAULTS.map((v) => apyOf(v) ?? 0))
  const deposits = VAULTS.reduce((sum, v) => sum + toUsd(metricsOf(v)?.sUSGBalance, metricsOf(v)?.sUSGPrice), 0)

  const sUSG = SAVINGS_VAULTS.sUSG

  return (
    <SavingsProductsV2
      rows={VAULTS.map((v) => ({ vault: v, apy: apyOf(v), tvl: tvlOf(v), deposit: toUsd(metricsOf(v)?.sUSGBalance, metricsOf(v)?.sUSGPrice) }))}
      totalTvl={totalTvl}
      bestApy={bestApy}
      deposits={deposits}
      docsHref={sUSG.docsHref}
    />
  )
}
