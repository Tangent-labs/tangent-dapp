import { ButtonHTMLAttributes } from "react"
import { cn } from "@/lib/utils"

type ButtonTabProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  label: string
  active: boolean
}

export function ButtonTab({ label, active, className, ...props }: ButtonTabProps) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      data-state={active ? "active" : "inactive"}
      className={cn(
        className,
        "inline-flex h-7 items-center justify-center whitespace-nowrap rounded-md border-0 !py-0 px-2.5 text-xs font-medium tabular-nums transition-colors duration-150 disabled:cursor-not-allowed",
        active ? "bg-white/[0.09] text-white" : "text-ink-3 hover:text-ink-2"
      )}
      {...props}
    >
      {label}
    </button>
  )
}
