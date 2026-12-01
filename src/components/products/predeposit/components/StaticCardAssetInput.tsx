import { TokenImage } from "@/components/design_system/structure/token_image"
import { specialTokensList } from "../../usg/usg_repository"

type StaticCardAssetInputProps = {
  assetName: string
  logoKey: string
}

export const StaticCardAssetInput = ({ assetName, logoKey }: StaticCardAssetInputProps) => {
  const single = !assetName.includes("/") || specialTokensList.includes(assetName?.substring(0, assetName?.indexOf(" ")))
  return (
    <span className="flex h-9 items-center gap-2 rounded-lg bg-white/[0.07] px-2 text-[13px] font-medium">
      <TokenImage token={logoKey} size={single ? 20 : 32} className={single ? "h-5 w-5" : "h-6 w-auto"} />
      {assetName}
    </span>
  )
}
