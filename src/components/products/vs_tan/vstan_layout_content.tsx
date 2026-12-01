"use client"

import { TanLayoutV2 } from "@/v2/tan/tan-page"

export const VsTanLayoutContent = ({ children }: Readonly<{ children: React.ReactNode }>) => {
  return <TanLayoutV2>{children}</TanLayoutV2>
}

// One shared element : EvolutionBox compares old and new by reference, so both helpers must
// return the very same instance for an already-infinite date to read as unchanged.

// Unlock date a position currently has

// Unlock date the Extend button would move it to : perma lock never unlocks, otherwise the lock is
// reset to its full duration
