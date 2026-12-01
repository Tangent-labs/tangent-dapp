"use client"

import { useMemo } from "react"

import { DepositReceiveAsset } from "@/components/products/usg/usg_type"
import { TokenDialogV2, TokenOption } from "@/v2/ui/token-dialog"

type OptionT = DepositReceiveAsset

interface AssetSelectionDialogProps<T extends OptionT> {
  options: T[]
  value?: string
  onChange: (v: string) => void
  className?: string
  placeholder?: string
  template: (option: T) => React.ReactNode
  itemSize?: number
  disabled?: boolean
}

export function AssetSelectionDialog<T extends OptionT>({ options, value, onChange, placeholder = "Select…", disabled }: AssetSelectionDialogProps<T>) {
  const selected = useMemo(
    () =>
      options.find((o) => {
        return o.value === value || o.symbol === value
      }) ?? null,
    [options, value]
  )

  const handleSelect = (symbol: string) => {
    onChange(symbol)
  }

  return (
    <TokenDialogV2
      options={options as unknown as TokenOption[]}
      selected={selected as unknown as TokenOption | null}
      onSelect={handleSelect}
      placeholder={placeholder}
      disabled={disabled}
    />
  )
}
