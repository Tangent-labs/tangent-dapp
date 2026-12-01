import { HTMLAttributes, forwardRef } from "react"
import { cn } from "@/lib/utils"

type ReliefCardProps = HTMLAttributes<HTMLDivElement>

export const ReliefCard = forwardRef<HTMLDivElement, ReliefCardProps>(({ children, className = "", ...props }, ref) => {
  return (
    <div ref={ref} {...props} className={cn("relative overflow-hidden rounded-2xl border border-hairline bg-surface", className)}>
      {children}
    </div>
  )
})

ReliefCard.displayName = "ReliefCard"
