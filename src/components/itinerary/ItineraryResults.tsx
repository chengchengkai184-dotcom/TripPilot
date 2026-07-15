import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type {
  DailyItinerary,
  GenerationProgress as GenerationProgressState,
  GeneratedItinerary,
} from '../../types/itinerary'
import BatchErrorCard from './BatchErrorCard'
import BudgetOverview from './BudgetOverview'
import DailyItineraryCard from './DailyItineraryCard'
import GenerationProgress from './GenerationProgress'
import ItinerarySummary from './ItinerarySummary'
import RouteOverview from './RouteOverview'

type ItineraryResultsProps = {
  itinerary: GeneratedItinerary
  requestError: string
  isLoading: boolean
  progress: GenerationProgressState
  isPreviousResult: boolean
  onEdit: () => void
  onRegenerate: () => void
  onCancel: () => void
  onContinue: () => void
  onRetryBatch: (days: number[]) => void
  onBackToBudget: () => void
}

function ItineraryResults({
  itinerary,
  requestError,
  isLoading,
  progress,
  isPreviousResult,
  onEdit,
  onRegenerate,
  onCancel,
  onContinue,
  onRetryBatch,
  onBackToBudget,
}: ItineraryResultsProps) {
  const [openDays, setOpenDays] = useState<number[]>([1])
  const [scrollTop, setScrollTop] = useState(0)
  const [viewportHeight, setViewportHeight] = useState(
    typeof window === 'undefined' ? 900 : window.innerHeight,
  )
  const [listOffsetTop, setListOffsetTop] = useState(0)
  const listRef = useRef<HTMLDivElement | null>(null)
  const generatedPlanMap = useMemo(
    () => new Map(itinerary.dailyPlans.map((plan) => [plan.day, plan])),
    [itinerary.dailyPlans],
  )
  const displayPlans: DailyItinerary[] = useMemo(
    () =>
      itinerary.outline?.dayOutlines.map((outline) => {
        const generatedPlan = generatedPlanMap.get(outline.day)

        if (generatedPlan !== undefined) {
          return generatedPlan
        }

        return {
          day: outline.day,
          date: outline.date,
          theme: outline.theme,
          area: outline.city,
          morning: {
            title: '待生成',
            description: '该天详情将在对应批次完成后显示。',
            duration: '',
            transport: '',
          },
          afternoon: {
            title: '待生成',
            description: '正在等待AI补充下午安排。',
            duration: '',
            transport: '',
          },
          evening: {
            title: '待生成',
            description: '正在等待AI补充晚上安排。',
            duration: '',
            transport: '',
          },
          meals: {
            breakfast: '',
            lunch: '',
            dinner: '',
          },
          estimatedBudget: {
            accommodation: 0,
            food: 0,
            transport: 0,
            activities: 0,
            other: outline.targetBudget,
            total: outline.targetBudget,
          },
          photography: {
            recommendedTime: '',
            recommendedLocation: outline.mainAreas.join('、'),
            suggestion: '',
          },
          tips: [],
          verificationRequired: [],
        }
      }) ?? itinerary.dailyPlans,
    [generatedPlanMap, itinerary.dailyPlans, itinerary.outline?.dayOutlines],
  )
  const itemHeights = useMemo(
    () => displayPlans.map((plan) => (openDays.includes(plan.day) ? 620 : 148)),
    [displayPlans, openDays],
  )
  const itemOffsets = useMemo(() => {
    const offsets: number[] = []
    let nextOffset = 0

    itemHeights.forEach((height) => {
      offsets.push(nextOffset)
      nextOffset += height
    })

    return offsets
  }, [itemHeights])
  const totalListHeight = itemHeights.reduce((sum, height) => sum + height, 0)
  const viewportStart = Math.max(scrollTop - listOffsetTop - 600, 0)
  const viewportEnd = viewportStart + viewportHeight + 1200
  const startIndex = Math.max(
    itemOffsets.findIndex(
      (offset, index) => offset + itemHeights[index] >= viewportStart,
    ),
    0,
  )
  const endIndex = Math.min(
    displayPlans.findIndex((_, index) => itemOffsets[index] > viewportEnd) === -1
      ? displayPlans.length
      : displayPlans.findIndex((_, index) => itemOffsets[index] > viewportEnd) + 1,
    displayPlans.length,
  )
  const visiblePlans = displayPlans.slice(startIndex, endIndex)
  const topSpacerHeight = itemOffsets[startIndex] ?? 0
  const bottomSpacerHeight = Math.max(
    totalListHeight -
      topSpacerHeight -
      visiblePlans.reduce((sum, plan) => {
        const index = displayPlans.findIndex((item) => item.day === plan.day)

        return sum + (itemHeights[index] ?? 148)
      }, 0),
    0,
  )

  useEffect(() => {
    function handleViewportChange() {
      setScrollTop(window.scrollY)
      setViewportHeight(window.innerHeight)
      setListOffsetTop(
        listRef.current === null
          ? 0
          : listRef.current.getBoundingClientRect().top + window.scrollY,
      )
    }

    handleViewportChange()
    window.addEventListener('scroll', handleViewportChange, { passive: true })
    window.addEventListener('resize', handleViewportChange)

    return () => {
      window.removeEventListener('scroll', handleViewportChange)
      window.removeEventListener('resize', handleViewportChange)
    }
  }, [])

  const toggleDay = useCallback((day: number) => {
    setOpenDays((currentDays) =>
      currentDays.includes(day)
        ? currentDays.filter((item) => item !== day)
        : [...currentDays, day],
    )
  }, [])

  const expandAll = useCallback(() => {
    setOpenDays(displayPlans.map((plan) => plan.day))
  }, [displayPlans])

  const collapseAll = useCallback(() => {
    setOpenDays([])
  }, [])

  return (
    <section className="itinerary-results">
      <div className="itinerary-results-header">
        <div>
          <span className="version-pill">TripPilot V3.1</span>
          {isPreviousResult && (
            <span className="version-pill">上一次生成结果</span>
          )}
          <h1>AI行程规划</h1>
          <p>
            {itinerary.source === 'deepseek'
              ? 'AI行程仅作为规划参考，营业时间、价格、天气和交通安排请在出发前核验。'
              : '这是历史演示数据，重新生成后将使用DeepSeek AI。'}
          </p>
        </div>
        <div className="itinerary-actions">
          <button
            className="secondary-button"
            type="button"
            onClick={onEdit}
            disabled={isLoading}
          >
            重新编辑
          </button>
          <button
            className="secondary-button"
            type="button"
            onClick={onRegenerate}
            disabled={isLoading}
          >
            {isLoading ? '正在生成专属行程……' : '重新生成'}
          </button>
          {!isLoading && progress.stage === 'cancelled' && (
            <button
              className="secondary-button"
              type="button"
              onClick={onContinue}
            >
              继续生成
            </button>
          )}
          <button className="secondary-button" type="button" onClick={expandAll}>
            展开全部
          </button>
          <button className="secondary-button" type="button" onClick={collapseAll}>
            收起全部
          </button>
          <button className="primary-button" type="button" onClick={onBackToBudget}>
            返回预算规划
          </button>
        </div>
      </div>

      {requestError !== '' && (
        <div className="itinerary-error" role="status">
          <strong>{isPreviousResult ? '本次生成失败' : '生成失败'}</strong>
          <p>{requestError}</p>
          {isPreviousResult && <p>当前页面保留显示上一次成功生成的行程。</p>}
          {isPreviousResult && (
            <button
              className="secondary-button"
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            >
              查看上一次结果
            </button>
          )}
          <button
            className="secondary-button"
            type="button"
            onClick={onRegenerate}
            disabled={isLoading}
          >
            重新尝试
          </button>
        </div>
      )}

      <GenerationProgress
        progress={progress}
        isLoading={isLoading}
        onCancel={onCancel}
        onContinue={onContinue}
      />
      <ItinerarySummary itinerary={itinerary} />
      <RouteOverview outline={itinerary.outline} />
      <BudgetOverview
        summary={itinerary.budgetSummary}
        note={itinerary.budgetNote}
      />

      {itinerary.batchErrors.length > 0 && (
        <div className="batch-error-list">
          {itinerary.batchErrors.map((error) => (
            <BatchErrorCard
              key={error.id}
              error={error}
              isLoading={isLoading}
              onRetry={onRetryBatch}
            />
          ))}
        </div>
      )}

      <div className="daily-list virtual-day-list" ref={listRef}>
        <div style={{ height: topSpacerHeight }} />
        {visiblePlans.map((plan) => (
          <DailyItineraryCard
            key={plan.day}
            plan={plan}
            isOpen={openDays.includes(plan.day)}
            onToggle={() => toggleDay(plan.day)}
          />
        ))}
        <div style={{ height: bottomSpacerHeight }} />
      </div>
    </section>
  )
}

export default ItineraryResults
