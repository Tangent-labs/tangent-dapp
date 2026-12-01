"use client"

import { ReactNode, useLayoutEffect, useRef, useState } from "react"
import { usePathname } from "next/navigation"

const DURATION = 260
const EASE = "cubic-bezier(0.22, 1, 0.36, 1)"

/**
 * Wraps the market form so switching action tabs (Deposit & borrow, Deposit, Repay…) reads as one motion:
 * the new form fades and rises in, and the panel height eases from the old form to the new one instead of jumping.
 * Presentation only; the forms themselves are the route children.
 */
export function TabSwap({ children }: { children: ReactNode }) {
  const tab = usePathname().split("/").pop() ?? ""
  const outer = useRef<HTMLDivElement>(null)
  const inner = useRef<HTMLDivElement>(null)
  const lastHeight = useRef(0)
  const lastTab = useRef(tab)
  const [height, setHeight] = useState<number>()

  // keep the height of the form on screen, so a switch knows where it starts from
  useLayoutEffect(() => {
    const el = inner.current
    if (!el || typeof ResizeObserver === "undefined") return
    const ro = new ResizeObserver(() => {
      if (height === undefined) lastHeight.current = el.offsetHeight
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [height])

  useLayoutEffect(() => {
    if (lastTab.current === tab) return
    lastTab.current = tab
    const from = lastHeight.current
    const to = inner.current?.offsetHeight ?? from
    if (!from || from === to) return
    // start at the old height, then ease to the new one on the next frame
    setHeight(from)
    const raf = requestAnimationFrame(() => setHeight(to))
    const done = window.setTimeout(() => {
      setHeight(undefined)
      lastHeight.current = inner.current?.offsetHeight ?? to
    }, DURATION + 40)
    return () => {
      cancelAnimationFrame(raf)
      window.clearTimeout(done)
    }
  }, [tab])

  return (
    <div
      ref={outer}
      className={`transition-[height] motion-reduce:transition-none ${height === undefined ? "" : "overflow-hidden"}`}
      style={{ height, transitionDuration: `${DURATION}ms`, transitionTimingFunction: EASE }}
    >
      <div ref={inner} key={tab} className="v2-tab-in flex flex-col gap-3">
        {children}
      </div>
    </div>
  )
}
