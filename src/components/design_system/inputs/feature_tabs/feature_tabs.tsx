"use client"

import { Address } from "viem"
import { FeatureTabsV2 } from "@/v2/record/feature-tabs"

type FeatureTabsProps = {
  feature: string
  activeTab: string
  canLeverage: boolean
  marketAddress: Address
  isDepositPaused: boolean
  isBorrowPaused: boolean
  isLeveragePaused: boolean
  onClickBorrow: () => void
  onClickRepay: () => void
  onTabClick: (v: string) => void
  onTabClickLeverage: () => void
}

export const FeatureTabs = ({
  feature,
  activeTab,
  canLeverage,
  marketAddress,
  isDepositPaused,
  isBorrowPaused,
  isLeveragePaused,
  onClickBorrow,
  onClickRepay,
  onTabClick,
  onTabClickLeverage,
}: FeatureTabsProps) => {
  return (
    <FeatureTabsV2
      feature={feature}
      activeTab={activeTab}
      canLeverage={canLeverage}
      marketAddress={marketAddress}
      isDepositPaused={isDepositPaused}
      isBorrowPaused={isBorrowPaused}
      isLeveragePaused={isLeveragePaused}
      onClickBorrow={onClickBorrow}
      onClickRepay={onClickRepay}
      onTabClick={onTabClick}
      onTabClickLeverage={onTabClickLeverage}
    />
  )
}
