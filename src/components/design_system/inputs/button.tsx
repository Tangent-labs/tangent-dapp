"use client"

import { cn } from "@/lib/utils"
import { ButtonHTMLAttributes, useRef, ReactNode, useEffect, useState } from "react"

export const BUTTON_SIZES = {
  sm: { wrapper: "h-[30px]", inner: "h-full px-3 text-xs" },
  md: { wrapper: "", inner: "px-4 py-2.5 text-sm" },
} as const

export type ButtonSize = keyof typeof BUTTON_SIZES

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  label?: string
  children?: ReactNode
  state?: "active" | "inactive" | "disabled"
  hasLoadingState?: boolean
  isLoading?: boolean
  classNameChild?: string
  size?: ButtonSize
}

export const Button = ({
  label,
  state = "active",
  className,
  classNameChild,
  disabled,
  children,
  onClick,
  hasLoadingState = false,
  isLoading,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars -- V2 has a single size; pulled out so it never reaches the DOM via ...props
  size,
  ...props
}: ButtonProps) => {
  const [mounted, setMounted] = useState(false)

  // Use a consistent default during SSR
  const effectiveState = mounted ? state : "inactive"

  useEffect(() => {
    setMounted(true)
  }, [])

  const buttonRef = useRef<HTMLButtonElement>(null)
  const isDisabled = effectiveState !== "active" || disabled

  return (
    <div className={cn("relative inline-flex w-full", className)}>
      <button
        {...props}
        ref={buttonRef}
        disabled={isDisabled}
        data-state={effectiveState}
        onClick={(e) => {
          if (isDisabled) return
          onClick?.(e)
        }}
        className={cn(
          "flex h-11 w-full items-center justify-center gap-2 rounded-[10px] px-4 font-sans text-sm font-semibold transition-[background-color,color,transform] duration-150 active:scale-[0.98] disabled:cursor-not-allowed",
          effectiveState === "active" ? "bg-action-fill text-on-fill hover:bg-action-fill-hover" : "bg-white/[0.07] text-ink-3",
          classNameChild
        )}
      >
        {hasLoadingState && isLoading && <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" aria-label="Loading" />}
        {children || label}
      </button>
    </div>
  )
}
