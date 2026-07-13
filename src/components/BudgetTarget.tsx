import type { BudgetDetails } from '../types/budget'
import { formatCurrency, formatPercentage } from '../utils/format'

type BudgetTargetProps = {
  details: BudgetDetails
}

function BudgetTarget({ details }: BudgetTargetProps) {
  const target = details.target
  const progressWidth = Math.min(target.usagePercentage, 100)
  const shouldShowOverBudget = target.status === 'over-budget'

  return (
    <section className={`panel target-card target-${target.status}`}>
      <div className="section-heading">
        <span>预算目标</span>
        <small>{target.statusLabel}</small>
      </div>

      <div className="target-grid">
        <div>
          <span>预算上限</span>
          <strong>{formatCurrency(target.limit)}</strong>
        </div>
        <div>
          <span>已使用</span>
          <strong>{formatCurrency(target.used)}</strong>
        </div>
        <div>
          <span>{shouldShowOverBudget ? '已超支' : '剩余'}</span>
          <strong>
            {formatCurrency(
              shouldShowOverBudget ? target.overBudget : target.remaining,
            )}
          </strong>
        </div>
      </div>

      <div className="target-progress-copy">
        <span>{target.description}</span>
        <strong>{formatPercentage(target.usagePercentage)}</strong>
      </div>

      <div className="target-progress-track" aria-hidden="true">
        <span
          className="target-progress-bar"
          style={{ width: `${progressWidth}%` }}
        />
      </div>
    </section>
  )
}

export default BudgetTarget
