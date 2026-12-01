"use client"

import { ReactNode, useEffect, useLayoutEffect, useRef, useState } from "react"
import { usePathname } from "next/navigation"

const DURATION = 260
const EASE = "cubic-bezier(0.22, 1, 0.36, 1)"
/** a height change this soon after a tab switch is the new form arriving (the route can land a beat after the URL) */
const SWITCH_WINDOW = 2000

/**
 * Wraps the market form so switching action tabs (Deposit & borrow, Deposit, Repay…) reads as one motion:
 * the new form fades and rises in, and the panel height eases from the old form to the new one instead of jumping.
 * Presentation only; the forms themselves are the route children.
 */
export function TabSwap({ children }: { children: ReactNode }) {
  const tab = usePathname().split("/").pop() ?? ""
  const inner = useRef<HTMLDivElement>(null)
  const prevHeight = useRef(0)
  const switchedAt = useRef(0)
  const timer = useRef<number>(0)
  const [height, setHeight] = useState<number>()

  useEffect(() => {
    switchedAt.current = performance.now()
  }, [tab])

  // the inner wrapper is keyed by tab, so watch the current one; its height is compared with the last one seen
  useLayoutEffect(() => {
    const el = inner.current
    if (!el || typeof ResizeObserver === "undefined") return
    const ro = new ResizeObserver(() => {
      const next = el.offsetHeight
      const prev = prevHeight.current
      prevHeight.current = next
      if (!prev || prev === next || performance.now() - switchedAt.current > SWITCH_WINDOW) return
      // start from the old height, ease to the new one, then hand the height back to the content
      setHeight(prev)
      requestAnimationFrame(() => requestAnimationFrame(() => setHeight(next)))
      window.clearTimeout(timer.current)
      timer.current = window.setTimeout(() => setHeight(undefined), DURATION + 60)
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [tab])

  useEffect(() => () => window.clearTimeout(timer.current), [])

  return (
    <div
      className={`transition-[height] motion-reduce:transition-none ${height === undefined ? "" : "overflow-hidden"}`}
      style={{ height, transitionDuration: `${DURATION}ms`, transitionTimingFunction: EASE }}
    >
      <div ref={inner} key={tab} className="v2-tab-in flex flex-col gap-3">
        {children}
      </div>
    </div>
  )
}
