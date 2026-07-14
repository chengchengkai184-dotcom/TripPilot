import type { TravelPreference } from '../../types/itinerary'
import { TRAVEL_PREFERENCES } from '../../utils/itinerary'

type PreferenceSelectorProps = {
  selectedPreferences: TravelPreference[]
  error?: string
  onChange: (preferences: TravelPreference[]) => void
}

function PreferenceSelector({
  selectedPreferences,
  error,
  onChange,
}: PreferenceSelectorProps) {
  function togglePreference(preference: TravelPreference) {
    if (selectedPreferences.includes(preference)) {
      onChange(selectedPreferences.filter((item) => item !== preference))
      return
    }

    onChange([...selectedPreferences, preference])
  }

  return (
    <div className="itinerary-field">
      <span className="field-label">旅行偏好</span>
      <span className="field-helper">至少选择一个，让AI行程更贴近你的兴趣</span>
      <div className="preference-grid">
        {TRAVEL_PREFERENCES.map((preference) => (
          <button
            key={preference}
            className={`preference-chip ${
              selectedPreferences.includes(preference) ? 'selected' : ''
            }`}
            type="button"
            onClick={() => togglePreference(preference)}
          >
            {preference}
          </button>
        ))}
      </div>
      {error !== undefined && <span className="field-error">{error}</span>}
    </div>
  )
}

export default PreferenceSelector
