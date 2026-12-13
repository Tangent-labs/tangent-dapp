import USGPortfolioContent from "@/components/products/usg/portfolio/usg_portfolio_content"
import { USGPortfolioProvider } from "@/components/products/usg/portfolio/usg_portfolio_context"

export default async function USGPortfolioPage() {
  return (
    <USGPortfolioProvider>
      <USGPortfolioContent />
    </USGPortfolioProvider>
  )
}
