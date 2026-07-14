import type { BudgetDetails } from '../types/budget'
import { formatCurrency, formatPercentage } from '../utils/format'

type BudgetBreakdownProps = {
  details: BudgetDetails
}

function BudgetBreakdown({ details }: BudgetBreakdownProps) {
  const rows = [
    {
      icon: '🏨',
      name: '住宿',
      amount: details.hotelTotal,
      percentage: details.hotelPercentage,
    },
    {
      icon: '🍜',
      name: '餐饮',
      amount: details.foodTotal,
      percentage: details.foodPercentage,
    },
    {
      icon: '✈️',
      name: '往返机票',
      amount: details.flightTotal,
      percentage: details.flightPercentage,
    },
    {
      icon: '🚇',
      name: '当地交通',
      amount: details.localTransportTotal,
      percentage: details.localTransportPercentage,
    },
    {
      icon: '🎟️',
      name: '门票与活动',
      amount: details.activityTotal,
      percentage: details.activityPercentage,
    },
    {
      icon: '🛡️',
      name: '签证与保险',
      amount: details.visaInsuranceTotal,
      percentage: details.visaInsurancePercentage,
    },
    {
      icon: '🛍️',
      name: '购物及备用',
      amount: details.shoppingReserveTotal,
      percentage: details.shoppingReservePercentage,
    },
  ]

  return (
    <section className="panel breakdown-card">
      <div className="section-heading">
        <span>预算明细</span>
        <small>支出占总预算比例</small>
      </div>

      <div className="breakdown-list">
        {rows.map((row) => (
          <div className="breakdown-row" key={row.name}>
            <div className="breakdown-main">
              <span className="breakdown-name">
                <span>{row.icon}</span>
                {row.name}
              </span>
              <span className="breakdown-value">
                <strong>{formatCurrency(row.amount)}</strong>
                <small>{formatPercentage(row.percentage)}</small>
              </span>
            </div>
            <div className="progress-track" aria-hidden="true">
              <span
                className="progress-bar"
                style={{ width: `${Math.min(row.percentage, 100)}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}

export default BudgetBreakdown
