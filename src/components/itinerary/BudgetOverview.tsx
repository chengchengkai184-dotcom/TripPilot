import { memo } from 'react'
import type { ItineraryBudgetSummary } from '../../types/itinerary'
import { formatCurrency, formatPercentage } from '../../utils/format'

type BudgetOverviewProps = {
  summary: ItineraryBudgetSummary
  note: string
}

function BudgetOverview({ summary, note }: BudgetOverviewProps) {
  const rows = [
    ['住宿', summary.accommodation],
    ['餐饮', summary.food],
    ['交通', summary.transport],
    ['活动', summary.activities],
    ['其他', summary.other],
  ] as const
  const total = summary.estimatedTotal

  return (
    <section className="panel budget-overview">
      <div className="section-heading">
        <span>预算概要</span>
        <small>程序校正后的汇总</small>
      </div>
      <div className="budget-overview-main">
        <div>
          <span>用户预算</span>
          <strong>{formatCurrency(summary.userBudget)}</strong>
        </div>
        <div>
          <span>AI预计支出</span>
          <strong>{formatCurrency(summary.estimatedTotal)}</strong>
        </div>
        <div>
          <span>{summary.difference > 0 ? '超支' : '剩余'}</span>
          <strong>{formatCurrency(Math.abs(summary.difference))}</strong>
        </div>
      </div>
      <div className="budget-ratio-list">
        {rows.map(([label, value]) => {
          const percentage = total === 0 ? 0 : (value / total) * 100

          return (
            <div key={label}>
              <span>{label}</span>
              <div className="progress-track">
                <span className="progress-bar" style={{ width: `${percentage}%` }} />
              </div>
              <small>
                {formatCurrency(value)} · {formatPercentage(percentage)}
              </small>
            </div>
          )
        })}
      </div>
      {note !== '' && <p className="budget-note">{note}</p>}
    </section>
  )
}

export default memo(BudgetOverview)
