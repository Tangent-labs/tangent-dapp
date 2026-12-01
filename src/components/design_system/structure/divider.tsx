type DividerProps = React.HTMLAttributes<HTMLHRElement>

export function Divider({ className, ...props }: DividerProps) {
  return <hr className={`${"my-3 h-px w-full border-0 bg-divider"} ${className || ""}`} {...props} />
}
