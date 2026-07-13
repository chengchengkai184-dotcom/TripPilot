import type { BudgetDetails } from '../types/budget'
import { formatCurrency } from '../utils/format'

type BudgetSummaryProps = {
  details: BudgetDetails
}

function BudgetSummary({ details }: BudgetSummaryProps) {
  return (
    <section className="total-card">
      <div className="total-card-top">
        <span>预计总预算</span>
        <em>{details.target.statusLabel}</em>
      </div>
      <strong>{formatCurrency(details.total)}</strong>
      <p>
        {details.travelDays}天旅行 · 每日约 {formatCurrency(details.dailyBudget)}
      </p>
    </section>
  )
}

export default BudgetSummary
