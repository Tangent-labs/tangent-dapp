import clsx from "clsx"
import { ButtonHTMLAttributes } from "react"

type ButtonTabProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  label: string
  active: boolean
}

export function LargeButtonTab({ label, active, className, ...props }: ButtonTabProps) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      data-state={active ? "active" : "inactive"}
      className={clsx(
        className,
        "h-[34px] w-full rounded-[6px] text-[13px] font-semibold transition-colors duration-150",
        active ? "bg-white/[0.14] text-white md:bg-white/[0.09]" : "text-ink-2 hover:text-white"
      )}
      {...props}
    >
      {label}
    </button>
  )
}
