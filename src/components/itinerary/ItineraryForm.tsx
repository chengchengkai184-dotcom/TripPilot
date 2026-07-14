import type {
  GeneratedItinerary,
  ItineraryFieldErrors,
  ItineraryInput,
  TravelPace,
  TravelPreference,
} from '../../types/itinerary'
import { TRAVEL_PACES } from '../../utils/itinerary'
import PreferenceSelector from './PreferenceSelector'

type ItineraryFormProps = {
  input: ItineraryInput
  errors: ItineraryFieldErrors
  requestError: string
  isLoading: boolean
  cachedItinerary: GeneratedItinerary | null
  onChange: (input: ItineraryInput) => void
  onSubmit: () => void
  onForceSubmit: () => void
  onImportBudget: () => void
  onUseCache: () => void
}

function ItineraryForm({
  input,
  errors,
  requestError,
  isLoading,
  cachedItinerary,
  onChange,
  onSubmit,
  onForceSubmit,
  onImportBudget,
  onUseCache,
}: ItineraryFormProps) {
  function updateField(field: keyof ItineraryInput, value: string) {
    onChange({
      ...input,
      [field]: value,
    })
  }

  function updatePreferences(preferences: TravelPreference[]) {
    onChange({
      ...input,
      preferences,
    })
  }

  return (
    <section className="panel itinerary-form-panel">
      <div className="section-heading">
        <span>AI行程规划</span>
        <small>DeepSeek AI生成</small>
      </div>
      <p className="itinerary-subtitle">
        告诉TripPilot你想去哪里，我们帮你整理每日行程。
      </p>
      <p className="itinerary-note">
        根据旅行天数不同，生成可能需要一段时间。AI行程仅作为规划参考，出发前请核验营业时间、价格、天气和交通安排。
      </p>

      <div className="itinerary-form-grid">
        <label className="itinerary-field">
          <span className="field-label">目的地</span>
          <span className="field-helper">示例：东京、挪威、云南</span>
          <input
            type="text"
            value={input.destination}
            onChange={(event) => updateField('destination', event.target.value)}
            onInput={(event) =>
              updateField('destination', event.currentTarget.value)
            }
            placeholder="东京、挪威、云南"
          />
          {errors.destination !== undefined && (
            <span className="field-error">{errors.destination}</span>
          )}
        </label>

        <label className="itinerary-field">
          <span className="field-label">出发日期</span>
          <span className="field-helper">用于生成每日日期</span>
          <input
            type="date"
            value={input.startDate}
            onChange={(event) => updateField('startDate', event.target.value)}
            onInput={(event) =>
              updateField('startDate', event.currentTarget.value)
            }
          />
        </label>

        <label className="itinerary-field">
          <span className="field-label">旅行天数</span>
          <span className="field-helper">最少1天</span>
          <input
            type="number"
            min="1"
            max="30"
            value={input.days}
            onChange={(event) => updateField('days', event.target.value)}
            onInput={(event) => updateField('days', event.currentTarget.value)}
          />
          {errors.days !== undefined && (
            <span className="field-error">{errors.days}</span>
          )}
        </label>

        <label className="itinerary-field">
          <span className="field-label">出行人数</span>
          <span className="field-helper">最少1人</span>
          <input
            type="number"
            min="1"
            max="20"
            value={input.travelers}
            onChange={(event) => updateField('travelers', event.target.value)}
            onInput={(event) =>
              updateField('travelers', event.currentTarget.value)
            }
          />
          {errors.travelers !== undefined && (
            <span className="field-error">{errors.travelers}</span>
          )}
        </label>

        <label className="itinerary-field">
          <span className="field-label">总预算</span>
          <span className="field-helper">单位：元，不能为负数</span>
          <div className="input-with-unit">
            <input
              type="number"
              min="0"
              value={input.budget}
              onChange={(event) => updateField('budget', event.target.value)}
              onInput={(event) =>
                updateField('budget', event.currentTarget.value)
              }
            />
            <span>元</span>
          </div>
          {errors.budget !== undefined && (
            <span className="field-error">{errors.budget}</span>
          )}
        </label>

        <div className="itinerary-field">
          <span className="field-label">旅行节奏</span>
          <span className="field-helper">选择每天安排的松紧程度</span>
          <div className="pace-options">
            {TRAVEL_PACES.map((pace) => (
              <button
                key={pace}
                className={`pace-option ${input.pace === pace ? 'selected' : ''}`}
                type="button"
                onClick={() => updateField('pace', pace as TravelPace)}
              >
                {pace}
              </button>
            ))}
          </div>
        </div>
      </div>

      <PreferenceSelector
        selectedPreferences={input.preferences}
        error={errors.preferences}
        onChange={updatePreferences}
      />

      <label className="itinerary-field">
        <span className="field-label">补充要求</span>
        <span className="field-helper">
          例如：不喜欢购物，希望多安排日出和自然风景。
        </span>
        <textarea
          value={input.notes}
          onChange={(event) => updateField('notes', event.target.value)}
          onInput={(event) => updateField('notes', event.currentTarget.value)}
          rows={4}
          placeholder="不喜欢购物，希望多安排日出和自然风景。"
        />
        {errors.notes !== undefined && (
          <span className="field-error">{errors.notes}</span>
        )}
      </label>

      {requestError !== '' && (
        <div className="itinerary-error" role="status">
          <strong>{cachedItinerary === null ? '生成提示' : '发现历史行程'}</strong>
          <p>{requestError}</p>
          {cachedItinerary !== null && (
            <div className="cache-actions">
              <button className="secondary-button" type="button" onClick={onUseCache}>
                查看缓存
              </button>
              <button
                className="primary-button"
                type="button"
                onClick={onForceSubmit}
                disabled={isLoading}
              >
                重新调用AI生成
              </button>
            </div>
          )}
        </div>
      )}

      <div className="itinerary-form-actions">
        <button
          className="secondary-button"
          type="button"
          onClick={onImportBudget}
          disabled={isLoading}
        >
          从预算规划导入
        </button>
        <button
          className="primary-button itinerary-submit"
          type="button"
          onClick={onSubmit}
          disabled={isLoading}
        >
          {isLoading ? '正在生成专属行程……' : '生成旅行行程'}
        </button>
      </div>
    </section>
  )
}

export default ItineraryForm
