import { useEffect, useMemo, useState } from 'react'
import BudgetAnalysis from './components/BudgetAnalysis'
import BudgetBreakdown from './components/BudgetBreakdown'
import BudgetForm from './components/BudgetForm'
import BudgetSummary from './components/BudgetSummary'
import BudgetTarget from './components/BudgetTarget'
import Hero from './components/Hero'
import Navbar from './components/Navbar'
import QuickPreset from './components/QuickPreset'
import './App.css'
import {
  calculateBudget,
  DEFAULT_BUDGET_INPUT,
  DEFAULT_PRESET_NAME,
  generatePresetPlans,
  isDefaultBudgetInput,
  sanitizeBudgetInput,
  sanitizeCostInput,
  sanitizeDaysInput,
} from './utils/budget'
import { clearStorage, loadBudgetState, saveBudgetState } from './utils/storage'
import type {
  BudgetDetails,
  BudgetField,
  BudgetInput,
  GeneratedPresetPlan,
  PresetName,
} from './types/budget'

const initialBudgetState = loadBudgetState()

function App() {
  const [budgetInput, setBudgetInput] = useState<BudgetInput>(
    initialBudgetState.input,
  )
  const [budgetDetails, setBudgetDetails] = useState<BudgetDetails>(() =>
    calculateBudget(initialBudgetState.input),
  )
  const [selectedPresetName, setSelectedPresetName] = useState<PresetName | null>(
    initialBudgetState.selectedPresetName,
  )
  const [isDirty, setIsDirty] = useState(false)
  const [isManuallyAdjusted, setIsManuallyAdjusted] = useState(
    initialBudgetState.isManuallyAdjusted,
  )
  const [isPresetRecommendationStale, setIsPresetRecommendationStale] =
    useState(false)
  const [notice, setNotice] = useState('')
  const presetPlans = useMemo(() => generatePresetPlans(budgetInput), [budgetInput])

  useEffect(() => {
    if (
      isDefaultBudgetInput(budgetInput) &&
      selectedPresetName === DEFAULT_PRESET_NAME &&
      !isManuallyAdjusted
    ) {
      clearStorage()
      return
    }

    saveBudgetState(budgetInput, selectedPresetName, isManuallyAdjusted)
  }, [budgetInput, selectedPresetName, isManuallyAdjusted])

  function handleComingSoon() {
    setNotice('该功能将在后续版本上线。')
  }

  function handleInputChange(field: BudgetField, value: string) {
    const safeValue =
      field === 'days' ? sanitizeDaysInput(value) : sanitizeCostInput(value)

    setBudgetInput((currentInput) => ({
      ...currentInput,
      [field]: safeValue,
    }))
    setIsDirty(true)

    if (
      selectedPresetName !== null &&
      field !== 'days' &&
      field !== 'budgetLimit'
    ) {
      setIsManuallyAdjusted(true)
    }

    if (field === 'days' || field === 'budgetLimit') {
      setIsPresetRecommendationStale(selectedPresetName !== null)
    }
  }

  function handleInputBlur(field: BudgetField) {
    setBudgetInput((currentInput) => {
      const safeInput = sanitizeBudgetInput(currentInput)

      if (field === 'days' || currentInput[field] !== safeInput[field]) {
        return safeInput
      }

      return currentInput
    })
  }

  function handlePresetSelect(plan: GeneratedPresetPlan) {
    const nextInput = sanitizeBudgetInput({
      ...budgetInput,
      ...plan.values,
    })

    setBudgetInput(nextInput)
    setSelectedPresetName(plan.name)
    setBudgetDetails(calculateBudget(nextInput))
    setIsDirty(false)
    setIsManuallyAdjusted(false)
    setIsPresetRecommendationStale(false)
  }

  function handleCalculate() {
    const safeInput = sanitizeBudgetInput(budgetInput)

    setBudgetInput(safeInput)
    setBudgetDetails(calculateBudget(safeInput))
    setIsDirty(false)
  }

  function handleReset() {
    clearStorage()
    setBudgetInput(DEFAULT_BUDGET_INPUT)
    setBudgetDetails(calculateBudget(DEFAULT_BUDGET_INPUT))
    setSelectedPresetName(DEFAULT_PRESET_NAME)
    setIsDirty(false)
    setIsManuallyAdjusted(false)
    setIsPresetRecommendationStale(false)
  }

  return (
    <div className="app-shell">
      <Navbar onComingSoon={handleComingSoon} />

      {notice !== '' && (
        <button className="notice" type="button" onClick={() => setNotice('')}>
          {notice}
        </button>
      )}

      <main className="page">
        <Hero />

        <div className="planner-layout">
          <div className="input-column">
            <QuickPreset
              plans={presetPlans}
              selectedPresetName={selectedPresetName}
              isManuallyAdjusted={isManuallyAdjusted}
              isPresetRecommendationStale={isPresetRecommendationStale}
              onSelect={handlePresetSelect}
            />
            <BudgetForm
              input={budgetInput}
              onChange={handleInputChange}
              onBlur={handleInputBlur}
              onCalculate={handleCalculate}
              onReset={handleReset}
              isDirty={isDirty}
            />
          </div>

          <aside className="result-column" aria-label="预算结果">
            <BudgetSummary details={budgetDetails} />
            <BudgetTarget details={budgetDetails} />
            <BudgetBreakdown details={budgetDetails} />
            <BudgetAnalysis details={budgetDetails} />
          </aside>
        </div>
      </main>
    </div>
  )
}

export default App
