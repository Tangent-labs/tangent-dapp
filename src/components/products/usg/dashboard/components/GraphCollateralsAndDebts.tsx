import { CollateralsDebtV2 } from "@/v2/dashboard/collaterals"
import { MarketDebtData, USGCollateralData } from "../../usg_type"

type CollateralsAndDebtsProps = {
  userData?: {
    totalUserDebt: bigint
    totalUserDeposit: bigint
    totalProtocolDeposit: bigint
    totalProtocolDebt: bigint
    USGCollateralsData: USGCollateralData[]
    marketDebtData: MarketDebtData[]
  }
  marketTVLMaxValue: number
}

export const GraphCollateralsAndDebts = ({ userData, marketTVLMaxValue }: CollateralsAndDebtsProps) => {
  return <CollateralsDebtV2 collaterals={userData?.USGCollateralsData} marketDebtData={userData?.marketDebtData} marketTVLMaxValue={marketTVLMaxValue} />
}
