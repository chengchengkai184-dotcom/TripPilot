import type {
  DailyBudget,
  DailyItinerary,
  ItineraryBudgetSummary,
} from '../types/itinerary'

function safeMoney(value: number) {
  return Number.isFinite(value) ? Math.max(Math.round(value), 0) : 0
}

function getDayTotal(budget: DailyBudget) {
  return (
    safeMoney(budget.accommodation) +
    safeMoney(budget.food) +
    safeMoney(budget.transport) +
    safeMoney(budget.activities) +
    safeMoney(budget.other)
  )
}

function normalizeDayBudget(budget: DailyBudget): DailyBudget {
  const nextBudget = {
    accommodation: safeMoney(budget.accommodation),
    food: safeMoney(budget.food),
    transport: safeMoney(budget.transport),
    activities: safeMoney(budget.activities),
    other: safeMoney(budget.other),
    total: 0,
  }

  return {
    ...nextBudget,
    total: getDayTotal(nextBudget),
  }
}

export function calibrateItineraryBudget(
  dailyPlans: DailyItinerary[],
  userBudget: number,
): {
  dailyPlans: DailyItinerary[]
  budgetSummary: ItineraryBudgetSummary
  budgetNote: string
} {
  const safeUserBudget = safeMoney(userBudget)
  const normalizedPlans = dailyPlans.map((plan) => ({
    ...plan,
    estimatedBudget: normalizeDayBudget(plan.estimatedBudget),
  }))
  const originalTotal = normalizedPlans.reduce(
    (sum, plan) => sum + plan.estimatedBudget.total,
    0,
  )
  let budgetNote = ''

  if (safeUserBudget > 0 && originalTotal > safeUserBudget) {
    const fixedTotal = normalizedPlans.reduce(
      (sum, plan) =>
        sum +
        plan.estimatedBudget.accommodation +
        plan.estimatedBudget.transport,
      0,
    )
    const flexibleTotal = normalizedPlans.reduce(
      (sum, plan) =>
        sum +
        plan.estimatedBudget.food +
        plan.estimatedBudget.activities +
        plan.estimatedBudget.other,
      0,
    )
    const availableFlexible = Math.max(safeUserBudget - fixedTotal, 0)
    const ratio =
      flexibleTotal === 0 ? 1 : Math.min(availableFlexible / flexibleTotal, 1)

    normalizedPlans.forEach((plan) => {
      const nextBudget = {
        accommodation: plan.estimatedBudget.accommodation,
        transport: plan.estimatedBudget.transport,
        food: safeMoney(plan.estimatedBudget.food * ratio),
        activities: safeMoney(plan.estimatedBudget.activities * ratio),
        other: safeMoney(plan.estimatedBudget.other * ratio),
        total: 0,
      }

      plan.estimatedBudget = {
        ...nextBudget,
        total: getDayTotal(nextBudget),
      }
    })
    budgetNote = 'AI预计支出超过用户预算，已按比例压缩餐饮、活动和其他弹性支出。'
  }

  const totals = normalizedPlans.reduce(
    (sum, plan) => ({
      accommodation: sum.accommodation + plan.estimatedBudget.accommodation,
      food: sum.food + plan.estimatedBudget.food,
      transport: sum.transport + plan.estimatedBudget.transport,
      activities: sum.activities + plan.estimatedBudget.activities,
      other: sum.other + plan.estimatedBudget.other,
      estimatedTotal: sum.estimatedTotal + plan.estimatedBudget.total,
    }),
    {
      accommodation: 0,
      food: 0,
      transport: 0,
      activities: 0,
      other: 0,
      estimatedTotal: 0,
    },
  )

  if (
    budgetNote === '' &&
    safeUserBudget > 0 &&
    totals.estimatedTotal < safeUserBudget * 0.85
  ) {
    budgetNote = 'AI预计支出低于预算，剩余金额可作为应急资金。'
  }

  return {
    dailyPlans: normalizedPlans,
    budgetSummary: {
      ...totals,
      userBudget: safeUserBudget,
      difference: totals.estimatedTotal - safeUserBudget,
    },
    budgetNote,
  }
}
