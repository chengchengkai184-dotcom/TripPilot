import { memo } from 'react'
import type {
  DailyItinerary,
  ItineraryActivity,
} from '../../types/itinerary'
import { formatCurrency } from '../../utils/format'

type DailyItineraryCardProps = {
  plan: DailyItinerary
  isOpen: boolean
  onToggle: () => void
}

const timelineItems: Array<[string, keyof Pick<DailyItinerary, 'morning' | 'afternoon' | 'evening'>]> = [
  ['上午', 'morning'],
  ['下午', 'afternoon'],
  ['晚上', 'evening'],
]

function TimelineItem({
  label,
  activity,
}: {
  label: string
  activity: ItineraryActivity
}) {
  return (
    <div className="timeline-item">
      <span>{label}</span>
      <div>
        <strong>{activity.title || '待生成'}</strong>
        <p>{activity.description}</p>
        <small>{activity.transport}</small>
      </div>
    </div>
  )
}

function DailyItineraryCard({
  plan,
  isOpen,
  onToggle,
}: DailyItineraryCardProps) {
  const isPending = plan.morning.title === '待生成'

  return (
    <article className={`daily-card ${isPending ? 'daily-card-pending' : ''}`}>
      <button className="daily-card-header" type="button" onClick={onToggle}>
        <span>
          Day {plan.day}
          <small>{plan.date}</small>
        </span>
        <strong>{plan.area || '待定城市'}</strong>
        <div>
          <b>{plan.theme}</b>
          <small>
            {plan.morning.title || '上午待生成'} ·{' '}
            {plan.afternoon.title || '下午待生成'} ·{' '}
            {plan.evening.title || '晚上待生成'}
          </small>
        </div>
        <strong>{formatCurrency(plan.estimatedBudget.total)}</strong>
        <em>{isOpen ? '收起' : '查看详情'}</em>
      </button>

      {isOpen && (
        <div className="daily-card-detail">
          <div className="day-timeline">
            {timelineItems.map(([label, key]) => (
              <TimelineItem key={key} label={label} activity={plan[key]} />
            ))}
          </div>
          <aside className="day-side">
            <div className="map-panel">
              <span>地图区域</span>
              <p>{plan.area || '待定城市'}</p>
              <small>
                {plan.photography.recommendedLocation ||
                  '地图将在后续版本接入，目前请结合城市和区域自行核验路线。'}
              </small>
            </div>
            <div>
              <span>预算</span>
              <p>{formatCurrency(plan.estimatedBudget.total)}</p>
              <small>
                住宿 {formatCurrency(plan.estimatedBudget.accommodation)} · 餐饮{' '}
                {formatCurrency(plan.estimatedBudget.food)} · 交通{' '}
                {formatCurrency(plan.estimatedBudget.transport)}
              </small>
            </div>
            <div>
              <span>餐饮</span>
              <p>
                午餐：{plan.meals.lunch || '自由安排'}；晚餐：
                {plan.meals.dinner || '自由安排'}
              </p>
            </div>
            <div>
              <span>摄影</span>
              <p>{plan.photography.suggestion || '根据天气和光线灵活安排。'}</p>
              <small>
                {plan.photography.recommendedTime}
                {plan.photography.recommendedLocation !== '' &&
                  ` · ${plan.photography.recommendedLocation}`}
              </small>
            </div>
            <div>
              <span>注意事项</span>
              <p>
                {plan.tips.length > 0
                  ? plan.tips.join('；')
                  : '出发前请核验关键信息。'}
              </p>
            </div>
            <div>
              <span>需要核验</span>
              <p>
                {plan.verificationRequired.length > 0
                  ? plan.verificationRequired.join('；')
                  : '营业时间、价格、交通和天气。'}
              </p>
            </div>
          </aside>
        </div>
      )}
    </article>
  )
}

export default memo(DailyItineraryCard)
