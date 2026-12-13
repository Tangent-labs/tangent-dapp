"use client"

import { Address } from "viem"
import { useCallback, useEffect, useState } from "react"

type State<T> = { account?: Address; data?: T; failed?: boolean }

/**
 * Loads one source once per wallet. `load` resolves to undefined when it fails and must be stable (module scope).
 * Data of a previous wallet is never returned, and a reload keeps the current data on screen until the new one is there.
 */
export const useWalletSource = <T>(account: Address | undefined, load: (account: Address) => Promise<T | undefined>) => {
  const [state, setState] = useState<State<T>>({})
  const [version, setVersion] = useState(0)

  useEffect(() => {
    if (!account) return
    let outdated = false

    load(account)
      .catch((e) => {
        console.error("Portfolio source failed to load:", e)
        return undefined
      })
      .then((data) => {
        if (outdated) return
        setState((prev) => (data !== undefined ? { account, data } : { account, data: prev.account === account ? prev.data : undefined, failed: true }))
      })

    return () => {
      outdated = true
    }
  }, [account, load, version])

  const reload = useCallback(() => {
    setState((prev) => ({ ...prev, failed: false }))
    setVersion((v) => v + 1)
  }, [])

  const current: State<T> = account && state.account === account ? state : {}
  return { data: current.data, failed: !!current.failed && current.data === undefined, reload }
}
