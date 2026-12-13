import {
  Activity,
  ArrowLeftRight,
  BarChart3,
  BookOpen,
  Gift,
  ListChecks,
  LucideIcon,
  PiggyBank,
  Rocket,
  Sprout,
  Users,
  Vote,
  Wallet,
  Wheat,
} from "lucide-react"
import { isOnMarket } from "@/components/products/product_nav/menu_bar_feature_controller"

export type NavItem = {
  href: string
  label: string
  icon: LucideIcon
  external?: boolean
  /** active-state rule, same as the live menu (markets own every /[id]/<action> route) */
  isActive?: (path: string) => boolean
}

export type NavGroup = { group: string | null; items: NavItem[] }

/**
 * Same destinations as the live MenuBarFeature, grouped by intent like the Aave Pro sidebar:
 * your portfolio, the protocol (products, harvest and analytics), the airdrop, and the outside resources last. Swap keeps the live default pair.
 * TAN is hidden for now (its pages still exist).
 */
export const NAV: NavGroup[] = [
  {
    group: null,
    items: [
      // rewards are claimed from the portfolio: /claim still answers, without a menu entry
      { href: "/portfolio", label: "Portfolio", icon: Wallet, isActive: (p) => p === "/portfolio" || p === "/claim" },
    ],
  },
  {
    group: "Protocol",
    items: [
      { href: "/", label: "Markets", icon: BarChart3, isActive: isOnMarket },
      // only sUSG is live for now: Savings opens it directly (the /stake list comes back with the other vaults)
      { href: "/stake/sUSG", label: "Savings", icon: PiggyBank, isActive: (p) => p.startsWith("/stake") },
      { href: "/earn", label: "Yields", icon: Sprout },
      {
        href: "/swap?tokenIn=0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48&tokenOut=0xb1c2db5d6ca03fce73dbd304d320bf76c55ae1b1",
        label: "Swap",
        icon: ArrowLeftRight,
        isActive: (p) => p === "/swap",
      },
      { href: "/harvest", label: "Harvest", icon: Wheat },
      { href: "/dashboard", label: "Analytics", icon: Activity },
    ],
  },
  {
    group: "Airdrop",
    items: [
      { href: "/claim-airdrop", label: "Checker", icon: Gift },
      { href: "/tasks", label: "Tasks", icon: ListChecks },
      { href: "/referral", label: "Referral", icon: Users },
      { href: "/boosts", label: "Boosts", icon: Rocket },
    ],
  },
  {
    group: "Resources",
    items: [
      { href: "https://snapshot.box/#/s:tangent-finance.eth", label: "Governance", icon: Vote, external: true },
      { href: "https://docs.tangent.finance/docs/overview", label: "Docs", icon: BookOpen, external: true },
    ],
  },
]

/** Footer links of the live app, shown as a small row at the bottom of the sidebar. */
export const SOCIALS = [
  { href: "https://x.com/Tangent_fi", label: "X" },
  { href: "https://t.me/+1xgNz42fNU01NGE0", label: "Telegram" },
  { href: "https://discord.gg/tangentfinance", label: "Discord" },
]

export const isItemActive = (item: NavItem, path: string) => !item.external && (item.isActive ? item.isActive(path) : path === item.href)

/** The four destinations people use most, in the phone tab bar. Everything else lives in the More sheet. */
const TAB_LABELS = ["Markets", "Portfolio", "Savings", "Swap"]
export const TABS = TAB_LABELS.map((label) => NAV.flatMap((g) => g.items).find((it) => it.label === label)!)
export const MORE: NavGroup[] = NAV.map((g) => ({ ...g, items: g.items.filter((it) => !TABS.includes(it)) })).filter((g) => g.items.length > 0)
