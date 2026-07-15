import { memo } from 'react'
import type { GeneratedItinerary } from '../../types/itinerary'
import { formatCurrency } from '../../utils/format'

type ItinerarySummaryProps = {
  itinerary: GeneratedItinerary
}

function ItinerarySummary({ itinerary }: ItinerarySummaryProps) {
  return (
    <section className="panel itinerary-summary-card">
      <div className="itinerary-summary-heading">
        <div>
          <span>{itinerary.source === 'deepseek' ? 'DeepSeek AI生成' : '历史演示数据'}</span>
          <h2>{itinerary.tripTitle || `${itinerary.destination}旅行行程`}</h2>
        </div>
        <small>{itinerary.model}</small>
      </div>

      <p>{itinerary.summary.overview}</p>

      <div className="itinerary-summary">
        <div>
          <span>目的地</span>
          <strong>{itinerary.destination}</strong>
        </div>
        <div>
          <span>旅行日期</span>
          <strong>{itinerary.startDate || '未设置'}</strong>
        </div>
        <div>
          <span>旅行天数</span>
          <strong>{itinerary.days}天</strong>
        </div>
        <div>
          <span>人数</span>
          <strong>{itinerary.travelers}人</strong>
        </div>
        <div>
          <span>总预算</span>
          <strong>{formatCurrency(itinerary.budget)}</strong>
        </div>
        <div>
          <span>每日平均预算</span>
          <strong>{formatCurrency(itinerary.averageDailyBudget)}</strong>
        </div>
        <div>
          <span>旅行节奏</span>
          <strong>{itinerary.pace}</strong>
        </div>
        <div>
          <span>已选择偏好</span>
          <strong>{itinerary.preferences.join('、')}</strong>
        </div>
      </div>

      {itinerary.summary.route.length > 0 && (
        <div className="route-overview">
          <span>路线概览</span>
          <p>{itinerary.summary.route.join(' → ')}</p>
        </div>
      )}

      <div className="ai-advisory">
        <strong>{itinerary.summary.budgetAssessment || '预算评价'}</strong>
        {itinerary.summary.warning !== '' && <p>{itinerary.summary.warning}</p>}
        <small>{itinerary.summary.verificationNotice}</small>
      </div>

      <div className="itinerary-budget-summary">
        <span>AI估算总额</span>
        <strong>{formatCurrency(itinerary.budgetSummary.estimatedTotal)}</strong>
        <span>与用户预算差额</span>
        <strong>{formatCurrency(itinerary.budgetSummary.difference)}</strong>
      </div>
    </section>
  )
}

export default memo(ItinerarySummary)
