import { useEffect, useMemo, useRef, useState } from 'react'
import BudgetAnalysis from './components/BudgetAnalysis'
import BudgetBreakdown from './components/BudgetBreakdown'
import BudgetForm from './components/BudgetForm'
import BudgetSummary from './components/BudgetSummary'
import BudgetTarget from './components/BudgetTarget'
import Hero from './components/Hero'
import Navbar from './components/Navbar'
import QuickPreset from './components/QuickPreset'
import ItineraryForm from './components/itinerary/ItineraryForm'
import ItineraryResults from './components/itinerary/ItineraryResults'
import {
  requestItineraryDays,
  requestItineraryOutline,
} from './services/itineraryApi'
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
import {
  DEFAULT_ITINERARY_INPUT,
  loadItineraryState,
  sanitizeItineraryInput,
  saveItineraryState,
  validateItineraryInput,
} from './utils/itinerary'
import { calibrateItineraryBudget } from './utils/itineraryBudget'
import type { AppModule } from './components/Navbar'
import type {
  BudgetDetails,
  BudgetField,
  BudgetInput,
  GeneratedPresetPlan,
  PresetName,
} from './types/budget'
import type {
  BudgetContext,
  DayOutline,
  GenerationProgress,
  GeneratedItinerary,
  ItineraryFieldErrors,
  ItineraryInput,
  ItineraryOutline,
} from './types/itinerary'

const initialBudgetState = loadBudgetState()
const initialItineraryState = loadItineraryState()

const INITIAL_PROGRESS: GenerationProgress = {
  stage: 'idle',
  message: '',
  completedDays: 0,
  totalDays: 0,
  startedAt: null,
  elapsedSeconds: 0,
}

function chunkDays(days: DayOutline[], size = 3) {
  const chunks: DayOutline[][] = []

  for (let index = 0; index < days.length; index += size) {
    chunks.push(days.slice(index, index + size))
  }

  return chunks
}

function getBatchId(days: DayOutline[]) {
  return `${days[0]?.day ?? 0}-${days[days.length - 1]?.day ?? 0}`
}

function getInputCacheKey(input: ItineraryInput) {
  const cacheInput = {
    destination: input.destination.trim(),
    startDate: input.startDate,
    days: input.days,
    travelers: input.travelers,
    budget: input.budget,
    pace: input.pace,
    preferences: [...input.preferences].sort(),
    additionalRequirements: input.notes.trim(),
  }

  return `trippilot-itinerary-cache-v1:${encodeURIComponent(
    JSON.stringify(cacheInput),
  )}`
}

function loadCachedItinerary(input: ItineraryInput) {
  const cachedValue = localStorage.getItem(getInputCacheKey(input))

  if (cachedValue === null) {
    return null
  }

  try {
    return JSON.parse(cachedValue) as GeneratedItinerary
  } catch {
    return null
  }
}

function saveCachedItinerary(input: ItineraryInput, itinerary: GeneratedItinerary) {
  localStorage.setItem(getInputCacheKey(input), JSON.stringify(itinerary))
}

function createItineraryFromOutline(
  outline: ItineraryOutline,
  input: ItineraryInput,
): GeneratedItinerary {
  const days = Number(input.days)
  const budget = Number(input.budget)
  const travelers = Number(input.travelers)

  return {
    tripTitle: outline.tripTitle,
    destination: outline.destination,
    startDate: input.startDate,
    days: Number.isFinite(days) ? days : outline.dayOutlines.length,
    travelers: Number.isFinite(travelers) ? travelers : 1,
    budget: Number.isFinite(budget) ? budget : 0,
    averageDailyBudget:
      Number.isFinite(days) && days > 0 && Number.isFinite(budget)
        ? Math.round(budget / days)
        : 0,
    pace: input.pace,
    preferences: input.preferences,
    notes: input.notes,
    summary: {
      overview: outline.overview,
      route: outline.route,
      budgetAssessment: '',
      warning: outline.warning,
      verificationNotice: outline.verificationNotice,
    },
    outline,
    dailyPlans: [],
    budgetSummary: {
      accommodation: outline.budgetPlan.accommodation,
      food: outline.budgetPlan.food,
      transport: outline.budgetPlan.transport,
      activities: outline.budgetPlan.activities,
      other: outline.budgetPlan.other,
      estimatedTotal: outline.budgetPlan.total,
      userBudget: Number.isFinite(budget) ? budget : 0,
      difference: outline.budgetPlan.total - (Number.isFinite(budget) ? budget : 0),
    },
    budgetNote: '',
    batchErrors: [],
    metrics: {
      outlineSeconds: 0,
      dayBatchSeconds: {},
      totalSeconds: 0,
    },
    generatedAt: outline.generatedAt,
    model: outline.model,
    source: 'deepseek',
  }
}

function App() {
  const [activeModule, setActiveModule] = useState<AppModule>(
    initialItineraryState.activeModule,
  )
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
  const [itineraryInput, setItineraryInput] = useState<ItineraryInput>(
    initialItineraryState.input,
  )
  const [itineraryErrors, setItineraryErrors] = useState<ItineraryFieldErrors>(
    {},
  )
  const [generatedItinerary, setGeneratedItinerary] =
    useState<GeneratedItinerary | null>(initialItineraryState.generatedItinerary)
  const [isEditingItinerary, setIsEditingItinerary] = useState(
    initialItineraryState.generatedItinerary === null,
  )
  const [isGeneratingItinerary, setIsGeneratingItinerary] = useState(false)
  const [itineraryRequestError, setItineraryRequestError] = useState('')
  const [generationProgress, setGenerationProgress] =
    useState<GenerationProgress>(INITIAL_PROGRESS)
  const [cachedItinerary, setCachedItinerary] = useState<GeneratedItinerary | null>(
    null,
  )
  const [isShowingPreviousItinerary, setIsShowingPreviousItinerary] =
    useState(false)
  const [notice, setNotice] = useState('')
  const abortControllerRef = useRef<AbortController | null>(null)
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

  useEffect(() => {
    saveItineraryState(itineraryInput, generatedItinerary, activeModule)
  }, [activeModule, generatedItinerary, itineraryInput])

  useEffect(() => {
    if (!isGeneratingItinerary || generationProgress.startedAt === null) {
      return undefined
    }

    const timer = window.setInterval(() => {
      setGenerationProgress((currentProgress) => ({
        ...currentProgress,
        elapsedSeconds: Math.max(
          Math.round((Date.now() - (currentProgress.startedAt ?? Date.now())) / 1000),
          0,
        ),
      }))
    }, 1000)

    return () => window.clearInterval(timer)
  }, [generationProgress.startedAt, isGeneratingItinerary])

  function handleComingSoon() {
    setNotice('该功能将在后续版本上线。')
  }

  function handleBudgetInputChange(field: BudgetField, value: string) {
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

  function handleBudgetInputBlur(field: BudgetField) {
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

  function handleBudgetCalculate() {
    const safeInput = sanitizeBudgetInput(budgetInput)

    setBudgetInput(safeInput)
    setBudgetDetails(calculateBudget(safeInput))
    setIsDirty(false)
  }

  function handleBudgetReset() {
    clearStorage()
    setBudgetInput(DEFAULT_BUDGET_INPUT)
    setBudgetDetails(calculateBudget(DEFAULT_BUDGET_INPUT))
    setSelectedPresetName(DEFAULT_PRESET_NAME)
    setIsDirty(false)
    setIsManuallyAdjusted(false)
    setIsPresetRecommendationStale(false)
  }

  function getBudgetContext(): BudgetContext {
    return {
      hotel: budgetDetails.hotelTotal,
      food: budgetDetails.foodTotal,
      flight: budgetDetails.flightTotal,
      localTransport: budgetDetails.localTransportTotal,
      activities: budgetDetails.activityTotal,
      visaInsurance: budgetDetails.visaInsuranceTotal,
      shoppingReserve: budgetDetails.shoppingReserveTotal,
    }
  }

  function handleItineraryInputChange(nextInput: ItineraryInput) {
    setItineraryInput(nextInput)
    setItineraryRequestError('')
    setCachedItinerary(null)
    setIsShowingPreviousItinerary(false)
  }

  function updateProgress(nextProgress: Partial<GenerationProgress>) {
    setGenerationProgress((currentProgress) => ({
      ...currentProgress,
      ...nextProgress,
    }))
  }

  async function generateRemainingDays(
    safeInput: ItineraryInput,
    baseItinerary: GeneratedItinerary,
    signal: AbortSignal,
  ) {
    const outline = baseItinerary.outline

    if (outline === null) {
      throw new Error('缺少行程骨架，无法继续生成。')
    }

    let workingItinerary = baseItinerary
    const completedDayNumbers = new Set(
      workingItinerary.dailyPlans.map((plan) => plan.day),
    )
    const remainingOutlines = outline.dayOutlines.filter(
      (day) => !completedDayNumbers.has(day.day),
    )
    const dayChunks = chunkDays(remainingOutlines)

    for (const dayChunk of dayChunks) {
      const batchId = getBatchId(dayChunk)
      const batchStart = Date.now()

      updateProgress({
        stage: 'days',
        message: `正在生成 Day ${dayChunk[0]?.day}–${dayChunk[dayChunk.length - 1]?.day}……`,
        completedDays: workingItinerary.dailyPlans.length,
        totalDays: outline.dayOutlines.length,
      })

      try {
        const batchDays = await requestItineraryDays(
          safeInput,
          outline,
          dayChunk,
          getBudgetContext(),
          signal,
        )
        const mergedPlans = [
          ...workingItinerary.dailyPlans.filter(
            (plan) => !batchDays.some((day) => day.day === plan.day),
          ),
          ...batchDays,
        ].sort((firstPlan, secondPlan) => firstPlan.day - secondPlan.day)
        const calibrated = calibrateItineraryBudget(
          mergedPlans,
          workingItinerary.budget,
        )

        workingItinerary = {
          ...workingItinerary,
          dailyPlans: calibrated.dailyPlans,
          budgetSummary: calibrated.budgetSummary,
          budgetNote: calibrated.budgetNote,
          batchErrors: workingItinerary.batchErrors.filter(
            (error) => error.id !== batchId,
          ),
          metrics: {
            ...workingItinerary.metrics,
            dayBatchSeconds: {
              ...workingItinerary.metrics.dayBatchSeconds,
              [batchId]: Math.round((Date.now() - batchStart) / 1000),
            },
          },
        }
        setGeneratedItinerary(workingItinerary)
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') {
          throw error
        }

        workingItinerary = {
          ...workingItinerary,
          batchErrors: [
            ...workingItinerary.batchErrors.filter(
              (batchError) => batchError.id !== batchId,
            ),
            {
              id: batchId,
              startDay: dayChunk[0]?.day ?? 0,
              endDay: dayChunk[dayChunk.length - 1]?.day ?? 0,
              dayNumbers: dayChunk.map((day) => day.day),
              message:
                error instanceof Error
                  ? error.message
                  : '当前批次生成失败，请重新生成这一批。',
            },
          ],
        }
        setGeneratedItinerary(workingItinerary)
      }
    }

    const totalSeconds =
      generationProgress.startedAt === null
        ? 0
        : Math.round((Date.now() - generationProgress.startedAt) / 1000)
    const finalItinerary = {
      ...workingItinerary,
      metrics: {
        ...workingItinerary.metrics,
        totalSeconds,
      },
    }

    setGeneratedItinerary(finalItinerary)

    if (
      finalItinerary.dailyPlans.length === finalItinerary.days &&
      finalItinerary.batchErrors.length === 0
    ) {
      saveCachedItinerary(safeInput, finalItinerary)
      updateProgress({
        stage: 'complete',
        message: '行程生成完成',
        completedDays: finalItinerary.days,
        totalDays: finalItinerary.days,
      })
      return
    }

    updateProgress({
      stage: 'failed',
      message: '部分批次生成失败，可重新生成对应批次。',
      completedDays: finalItinerary.dailyPlans.length,
      totalDays: finalItinerary.days,
    })
  }

  async function handleGenerateItinerary(forceRefresh = false) {
    if (isGeneratingItinerary) {
      return
    }

    const safeInput = sanitizeItineraryInput(itineraryInput)
    const errors = validateItineraryInput(safeInput)

    setItineraryInput(safeInput)
    setItineraryErrors(errors)
    setItineraryRequestError('')
    setCachedItinerary(null)

    if (Object.keys(errors).length > 0) {
      return
    }

    const cachedValue = loadCachedItinerary(safeInput)

    if (cachedValue !== null && !forceRefresh) {
      setCachedItinerary(cachedValue)
      setItineraryRequestError('发现相同条件下的历史行程。')
      return
    }

    const controller = new AbortController()
    const startedAt = Date.now()

    abortControllerRef.current = controller
    setIsGeneratingItinerary(true)
    setIsEditingItinerary(false)
    setIsShowingPreviousItinerary(generatedItinerary !== null)
    setGenerationProgress({
      stage: 'outline',
      message: '正在分析目的地与路线……',
      completedDays: 0,
      totalDays: Number(safeInput.days),
      startedAt,
      elapsedSeconds: 0,
    })

    try {
      const outlineStart = Date.now()
      const outline = await requestItineraryOutline(
        safeInput,
        getBudgetContext(),
        controller.signal,
      )
      const outlineSeconds = Math.round((Date.now() - outlineStart) / 1000)
      const baseItinerary = {
        ...createItineraryFromOutline(outline, safeInput),
        metrics: {
          outlineSeconds,
          dayBatchSeconds: {},
          totalSeconds: 0,
        },
      }

      setGeneratedItinerary(baseItinerary)
      setIsShowingPreviousItinerary(false)
      updateProgress({
        stage: 'outline-complete',
        message: `路线方案已完成，用时${outlineSeconds}秒`,
        completedDays: 0,
        totalDays: outline.dayOutlines.length,
      })
      await generateRemainingDays(safeInput, baseItinerary, controller.signal)
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        updateProgress({
          stage: 'cancelled',
          message: '生成已取消，可继续生成剩余天数',
        })
      } else {
        setItineraryRequestError(
          error instanceof Error
            ? error.message
            : '行程生成失败，请稍后重新尝试。',
        )
        updateProgress({
          stage: 'failed',
          message: '生成失败，可重新尝试。',
        })
      }
    } finally {
      setIsGeneratingItinerary(false)
      abortControllerRef.current = null
    }
  }

  function handleRegenerateItinerary() {
    void handleGenerateItinerary(true)
  }

  function handleCancelGeneration() {
    abortControllerRef.current?.abort()
  }

  async function handleContinueGeneration() {
    if (generatedItinerary === null || isGeneratingItinerary) {
      return
    }

    const safeInput = sanitizeItineraryInput(itineraryInput)
    const controller = new AbortController()

    abortControllerRef.current = controller
    setIsGeneratingItinerary(true)
    setItineraryRequestError('')
    setGenerationProgress((currentProgress) => ({
      ...currentProgress,
      stage: 'days',
      message: '正在继续生成剩余天数……',
      startedAt: currentProgress.startedAt ?? Date.now(),
    }))

    try {
      await generateRemainingDays(safeInput, generatedItinerary, controller.signal)
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        updateProgress({
          stage: 'cancelled',
          message: '生成已取消，可继续生成剩余天数',
        })
      } else {
        setItineraryRequestError(
          error instanceof Error
            ? error.message
            : '继续生成失败，请稍后重试。',
        )
      }
    } finally {
      setIsGeneratingItinerary(false)
      abortControllerRef.current = null
    }
  }

  async function handleRetryBatch(days: number[]) {
    if (
      generatedItinerary === null ||
      generatedItinerary.outline === null ||
      isGeneratingItinerary
    ) {
      return
    }

    const safeInput = sanitizeItineraryInput(itineraryInput)
    const dayOutlines = generatedItinerary.outline.dayOutlines.filter((day) =>
      days.includes(day.day),
    )
    const controller = new AbortController()

    abortControllerRef.current = controller
    setIsGeneratingItinerary(true)
    setItineraryRequestError('')

    try {
      const batchId = getBatchId(dayOutlines)

      updateProgress({
        stage: 'days',
        message: `正在重新生成 Day ${dayOutlines[0]?.day}–${dayOutlines[dayOutlines.length - 1]?.day}……`,
      })

      const batchDays = await requestItineraryDays(
        safeInput,
        generatedItinerary.outline,
        dayOutlines,
        getBudgetContext(),
        controller.signal,
      )
      const mergedPlans = [
        ...generatedItinerary.dailyPlans.filter(
          (plan) => !batchDays.some((day) => day.day === plan.day),
        ),
        ...batchDays,
      ].sort((firstPlan, secondPlan) => firstPlan.day - secondPlan.day)
      const calibrated = calibrateItineraryBudget(
        mergedPlans,
        generatedItinerary.budget,
      )
      const nextItinerary = {
        ...generatedItinerary,
        dailyPlans: calibrated.dailyPlans,
        budgetSummary: calibrated.budgetSummary,
        budgetNote: calibrated.budgetNote,
        batchErrors: generatedItinerary.batchErrors.filter(
          (error) => error.id !== batchId,
        ),
      }

      setGeneratedItinerary(nextItinerary)

      if (
        nextItinerary.dailyPlans.length === nextItinerary.days &&
        nextItinerary.batchErrors.length === 0
      ) {
        saveCachedItinerary(safeInput, nextItinerary)
      }
    } catch (error) {
      if (!(error instanceof DOMException && error.name === 'AbortError')) {
        setItineraryRequestError(
          error instanceof Error
            ? error.message
            : '重新生成这一批失败，请稍后重试。',
        )
      }
    } finally {
      setIsGeneratingItinerary(false)
      abortControllerRef.current = null
    }
  }

  function handleUseCachedItinerary() {
    if (cachedItinerary === null) {
      return
    }

    setGeneratedItinerary(cachedItinerary)
    setIsShowingPreviousItinerary(false)
    setIsEditingItinerary(false)
    setItineraryRequestError('')
  }

  function handleImportBudgetToItinerary() {
    setItineraryInput((currentInput) => ({
      ...currentInput,
      days: String(budgetDetails.travelDays),
      budget: String(budgetDetails.total),
    }))
    setItineraryRequestError('')
    setNotice('已从预算规划导入旅行天数和总预算。')
  }

  function handleResetItineraryInput() {
    setItineraryInput(DEFAULT_ITINERARY_INPUT)
    setGeneratedItinerary(null)
    setItineraryErrors({})
    setItineraryRequestError('')
    setIsShowingPreviousItinerary(false)
    setIsEditingItinerary(true)
  }

  function renderBudgetModule() {
    return (
      <>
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
              onChange={handleBudgetInputChange}
              onBlur={handleBudgetInputBlur}
              onCalculate={handleBudgetCalculate}
              onReset={handleBudgetReset}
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
      </>
    )
  }

  function renderItineraryModule() {
    if (generatedItinerary !== null && !isEditingItinerary) {
      return (
        <ItineraryResults
          itinerary={generatedItinerary}
          requestError={itineraryRequestError}
          isLoading={isGeneratingItinerary}
          progress={generationProgress}
          isPreviousResult={isShowingPreviousItinerary}
          onEdit={() => setIsEditingItinerary(true)}
          onRegenerate={handleRegenerateItinerary}
          onCancel={handleCancelGeneration}
          onContinue={handleContinueGeneration}
          onRetryBatch={handleRetryBatch}
          onBackToBudget={() => setActiveModule('budget')}
        />
      )
    }

    return (
      <section className="itinerary-layout">
        <ItineraryForm
          input={itineraryInput}
          errors={itineraryErrors}
          requestError={itineraryRequestError}
          isLoading={isGeneratingItinerary}
          cachedItinerary={cachedItinerary}
          onChange={handleItineraryInputChange}
          onSubmit={handleGenerateItinerary}
          onForceSubmit={() => handleGenerateItinerary(true)}
          onImportBudget={handleImportBudgetToItinerary}
          onUseCache={handleUseCachedItinerary}
        />
        <aside className="panel itinerary-preview">
          <span className="version-pill">TripPilot V3.1</span>
          <h2>AI行程规划</h2>
          <p>告诉TripPilot你想去哪里，我们帮你整理每日行程。</p>
          <p>当前版本通过本地Node后端安全调用DeepSeek，不会把API Key暴露给浏览器。</p>
          {generatedItinerary !== null && (
            <button
              className="secondary-button"
              type="button"
              onClick={() => setIsEditingItinerary(false)}
            >
              查看最近生成结果
            </button>
          )}
          <button
            className="secondary-button"
            type="button"
            onClick={handleResetItineraryInput}
          >
            清空行程输入
          </button>
        </aside>
      </section>
    )
  }

  return (
    <div className="app-shell">
      <Navbar
        activeModule={activeModule}
        onModuleChange={setActiveModule}
        onComingSoon={handleComingSoon}
      />

      {notice !== '' && (
        <button className="notice" type="button" onClick={() => setNotice('')}>
          {notice}
        </button>
      )}

      <main className="page">
        {activeModule === 'budget' ? renderBudgetModule() : renderItineraryModule()}
      </main>
    </div>
  )
}

export default App
