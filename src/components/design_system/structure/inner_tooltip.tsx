"use client"

import { ButtonHTMLAttributes, ReactNode } from "react"
import { HoverCard, HoverCardContent, HoverCardTrigger } from "@/components/ui/hover-card"

type InnerTooltipProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  innerContent: ReactNode
  children: ReactNode
}

export function InnerTooltip({ children, innerContent }: InnerTooltipProps) {
  return (
    <HoverCard openDelay={50} closeDelay={100}>
      <HoverCardTrigger asChild>{children}</HoverCardTrigger>
      <HoverCardContent side="top" className="z-[1001] w-fit rounded-[10px] border border-white/[0.08] bg-raised px-3 py-2.5 font-sans text-xs shadow-pop">
        {innerContent}
      </HoverCardContent>
    </HoverCard>
  )
}
