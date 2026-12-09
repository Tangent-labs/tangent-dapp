"use client"

import { useEffect, useState } from "react"
import { getPriceHistory, PRICE_HISTORY_TOKENS } from "@/components/products/usg/client_api"

type Point = { date: number; uv: number }

// one request per page load, shared by every card that draws the month line
let cache: Point[] | null = null
let pending: Promise<Point[]> | null = null

const load = () =>
  (pending ??= getPriceHistory([PRICE_HISTORY_TOKENS.USG], "1m")
    .then((data) => {
      const usg = data.find((t) => t.tokenAddress.toLowerCase() === PRICE_HISTORY_TOKENS.USG.toLowerCase())
      cache = (usg?.history ?? []).map((p) => ({ date: new Date(p.timestamp).getTime(), uv: Number(p.amount) }))
      return cache
    })
    .catch(() => {
      pending = null
      return []
    }))

/**
 * The USG price over the last month, for the cards labelled "Last month".
 * RootContext.priceHistory.USG follows the range picked on the Analytics chart (1y, all...), so it cannot back a fixed one-month line.
 */
export function useUsgMonth(): Point[] {
  const [points, setPoints] = useState<Point[]>(cache ?? [])
  useEffect(() => {
    if (cache) return
    let live = true
    load().then((p) => live && setPoints(p))
    return () => {
      live = false
    }
  }, [])
  return points
}
