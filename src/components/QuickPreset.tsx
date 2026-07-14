import type { GeneratedPresetPlan, PresetName } from '../types/budget'
import { formatCurrency } from '../utils/format'

type QuickPresetProps = {
  plans: GeneratedPresetPlan[]
  selectedPresetName: PresetName | null
  isManuallyAdjusted: boolean
  isPresetRecommendationStale: boolean
  onSelect: (plan: GeneratedPresetPlan) => void
}

function QuickPreset({
  plans,
  selectedPresetName,
  isManuallyAdjusted,
  isPresetRecommendationStale,
  onSelect,
}: QuickPresetProps) {
  return (
    <section className="panel">
      <div className="section-heading">
        <span>旅行方案</span>
        <small>根据旅行天数和预算上限动态推荐</small>
      </div>

      {selectedPresetName !== null && (
        <p className="preset-status">
          当前方案：{selectedPresetName}
          {isManuallyAdjusted && ` · 已根据“${selectedPresetName}”方案进行手动调整`}
          {isPresetRecommendationStale && ' · 方案推荐已更新，可重新选择方案'}
        </p>
      )}

      <div className="preset-grid">
        {plans.map((plan) => (
          <button
            key={plan.name}
            className={`preset-card ${
              selectedPresetName === plan.name ? 'selected' : ''
            }`}
            type="button"
            onClick={() => onSelect(plan)}
          >
            <span>{plan.name}</span>
            <small>{plan.description}</small>
            <strong>预计总支出 {formatCurrency(plan.targetTotal)}</strong>
            <dl>
              <div>
                <dt>每日约</dt>
                <dd>{formatCurrency(plan.dailyAverage)}</dd>
              </div>
              <div>
                <dt>住宿约</dt>
                <dd>{formatCurrency(plan.hotelPerNight)} / 晚</dd>
              </div>
              <div>
                <dt>活动与交通约</dt>
                <dd>{formatCurrency(plan.activityTransportTotal)}</dd>
              </div>
            </dl>
            {plan.targetTotal === 0 && <em>请先填写总预算上限</em>}
          </button>
        ))}
      </div>
    </section>
  )
}

export default QuickPreset
