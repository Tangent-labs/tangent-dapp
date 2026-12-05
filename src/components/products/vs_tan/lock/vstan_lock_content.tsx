"use client"

import { LockFormV2 } from "@/v2/tan/forms"

// Locking only ever takes TAN, so the asset slot is a static card rather than a selector.
// Mirrors the AssetSelectionDialog trigger, without the chevron and the interactive states.

export default function VsTanLockContent() {
  return <LockFormV2 />
}
