import { cn } from "@/lib/utils"

type TitleProps = Partial<React.HTMLAttributes<HTMLSpanElement>> & {
  label: string
  size: "normal" | "big" | "small"
}

export function Title({ label, size = "normal", className, ...props }: TitleProps) {
  const cssSizeClass = {
    small: "text-xl",
    normal: "text-[17px] tracking-[-0.01em]",
    big: "text-5xl",
  }

  return (
    <span className={cn(cssSizeClass[size], className, "font-semibold")} {...props}>
      {label}
    </span>
  )
}
