"use client"

import { useEffect } from "react"
import { usePathname, useRouter } from "next/navigation"
import { useUSGRecordContext } from "./usg_record_context"
import { FeatureTabs } from "@/components/design_system/inputs/feature_tabs/feature_tabs"
import { RecordLayoutV2 } from "@/v2/record/record-layout"

type USGRecordLayoutProps = {
  children: React.ReactNode
}

export default function USGRecordLayout({ children }: USGRecordLayoutProps) {
  const { feature, canLeverage, marketInfo, onChainData, setIsRepayAndWithdraw, setActiveTab, activeTab } = useUSGRecordContext()

  const marketPauseStruct = onChainData?.constants?.pauseStruct

  const router = useRouter()

  const path = usePathname()

  const onTabClick = (feat: string) => {
    if (feat.toLowerCase() === "deposit") {
      router.push(`/${marketInfo?.marketAddress}/deposit`)
    } else if (feat.toLowerCase() === "deposit&borrow") {
      router.push(`/${marketInfo?.marketAddress}/deposit-borrow`)
    } else if (feat.toLowerCase() === "repay") {
      router.push(`/${marketInfo?.marketAddress}/repay`)
    } else if (feat.toLowerCase() === "repay&withdraw") {
      router.push(`/${marketInfo?.marketAddress}/repay-withdraw`)
    } else {
      router.push(`/${marketInfo?.marketAddress}/${feat.toLowerCase()}`)
    }
  }

  const onClickBorrow = () => {
    setActiveTab("Borrow")
    router.push(`/${marketInfo?.marketAddress}/deposit-borrow`)
  }

  const onClickRepay = () => {
    setActiveTab("Repay")
    router.push(`/${marketInfo?.marketAddress}/repay-withdraw`)
  }

  const onTabClickLeverage = () => {
    if (canLeverage && process.env.NEXT_PUBLIC_IS_LEVERAGE_ON === "true") {
      onTabClick("leverage")
    }
  }

  const setupNavigationOnInit = () => {
    const lastIndexOfSlash = path?.lastIndexOf("/") + 1
    const feat = path.substring(lastIndexOfSlash, path.length)

    if (feat === "repay" || feat === "withdraw" || feat === "liquidate") {
      setIsRepayAndWithdraw(false)
      setActiveTab("Repay")
    }

    if (feat === "repay-withdraw") {
      setIsRepayAndWithdraw(true)
      setActiveTab("Repay")
    }
  }

  useEffect(() => {
    setupNavigationOnInit()
  }, [])

  const featureTabs = (
    <FeatureTabs
      feature={feature}
      activeTab={activeTab}
      canLeverage={canLeverage}
      marketAddress={marketInfo?.marketAddress}
      isDepositPaused={marketPauseStruct?.isDepositPaused || false}
      isBorrowPaused={marketPauseStruct?.isBorrowPaused || false}
      isLeveragePaused={marketPauseStruct?.isLeveragePaused || false}
      onTabClick={onTabClick}
      onTabClickLeverage={onTabClickLeverage}
      onClickBorrow={onClickBorrow}
      onClickRepay={onClickRepay}
    ></FeatureTabs>
  )

  return <RecordLayoutV2 featureTabs={featureTabs}>{children}</RecordLayoutV2>
}
