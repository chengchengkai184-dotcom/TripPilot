import type {
  BudgetAnalysisResult,
  BudgetDetails,
  BudgetInput,
  BudgetStatus,
  BudgetTarget,
  GeneratedPresetPlan,
  PresetConfig,
  PresetName,
} from '../types/budget'

export const PRESET_CONFIGS: PresetConfig[] = [
  {
    name: '穷游',
    description: '控制支出，适合学生和背包客',
    targetRate: 0.65,
    ratios: {
      hotel: 0.25,
      food: 0.15,
      flight: 0.35,
      other: 0.25,
    },
  },
  {
    name: '标准',
    description: '兼顾价格与体验',
    targetRate: 0.8,
    ratios: {
      hotel: 0.3,
      food: 0.2,
      flight: 0.3,
      other: 0.2,
    },
  },
  {
    name: '舒适',
    description: '住宿和餐饮更从容',
    targetRate: 0.92,
    ratios: {
      hotel: 0.38,
      food: 0.22,
      flight: 0.25,
      other: 0.15,
    },
  },
  {
    name: '豪华',
    description: '优先体验与品质',
    targetRate: 1,
    ratios: {
      hotel: 0.45,
      food: 0.25,
      flight: 0.2,
      other: 0.1,
    },
  },
]

function getPresetConfig(presetName: PresetName) {
  return (
    PRESET_CONFIGS.find((preset) => preset.name === presetName) ??
    PRESET_CONFIGS[1]
  )
}

export function toMinimumNumber(value: string, minimum: number) {
  const numberValue = Number(value)

  if (value === '' || Number.isNaN(numberValue)) {
    return minimum
  }

  return Math.max(numberValue, minimum)
}

export function sanitizeDaysInput(value: string) {
  if (value !== '' && Number(value) < 1) {
    return '1'
  }

  return value
}

export function sanitizeCostInput(value: string) {
  if (value !== '' && Number(value) < 0) {
    return '0'
  }

  return value
}

export function sanitizeBudgetInput(input: BudgetInput): BudgetInput {
  return {
    days: input.days === '' ? '1' : sanitizeDaysInput(input.days),
    hotelCost: sanitizeCostInput(input.hotelCost),
    foodCost: sanitizeCostInput(input.foodCost),
    flightCost: sanitizeCostInput(input.flightCost),
    otherCost: sanitizeCostInput(input.otherCost),
    budgetLimit: sanitizeCostInput(input.budgetLimit),
  }
}

export function generatePresetPlan(
  presetName: PresetName,
  travelDaysValue: string,
  budgetLimitValue: string,
): GeneratedPresetPlan {
  const preset = getPresetConfig(presetName)
  const travelDays = toMinimumNumber(travelDaysValue, 1)
  const budgetLimit = toMinimumNumber(budgetLimitValue, 0)
  const nights = Math.max(travelDays - 1, 0)
  const targetTotal = Math.round(budgetLimit * preset.targetRate)
  const hotelBudget = Math.round(targetTotal * preset.ratios.hotel)
  const foodBudget = Math.round(targetTotal * preset.ratios.food)
  const flightCost = Math.max(Math.round(targetTotal * preset.ratios.flight), 0)
  const hotelPerNight =
    nights === 0 ? 0 : Math.max(Math.round(hotelBudget / nights), 0)
  const foodPerDay = Math.max(Math.round(foodBudget / travelDays), 0)
  const finalHotelTotal = hotelPerNight * nights
  const finalFoodTotal = foodPerDay * travelDays
  const otherCost = Math.max(
    targetTotal - finalHotelTotal - finalFoodTotal - flightCost,
    0,
  )

  return {
    name: preset.name,
    description: preset.description,
    targetTotal,
    dailyAverage: Math.round(targetTotal / travelDays),
    hotelPerNight,
    foodPerDay,
    flightCost,
    otherCost,
    nights,
    values: {
      hotelCost: String(hotelPerNight),
      foodCost: String(foodPerDay),
      flightCost: String(flightCost),
      otherCost: String(otherCost),
    },
  }
}

export function generatePresetPlans(input: BudgetInput) {
  return PRESET_CONFIGS.map((preset) =>
    generatePresetPlan(preset.name, input.days, input.budgetLimit),
  )
}

function createDefaultBudgetInput(): BudgetInput {
  const baseInput: BudgetInput = {
    days: '7',
    hotelCost: '',
    foodCost: '',
    flightCost: '',
    otherCost: '',
    budgetLimit: '5000',
  }
  const standardPlan = generatePresetPlan(
    '标准',
    baseInput.days,
    baseInput.budgetLimit,
  )

  return {
    ...baseInput,
    ...standardPlan.values,
  }
}

export const DEFAULT_PRESET_NAME: PresetName = '标准'
export const DEFAULT_BUDGET_INPUT: BudgetInput = createDefaultBudgetInput()

export function isDefaultBudgetInput(input: BudgetInput) {
  return (
    input.days === DEFAULT_BUDGET_INPUT.days &&
    input.hotelCost === DEFAULT_BUDGET_INPUT.hotelCost &&
    input.foodCost === DEFAULT_BUDGET_INPUT.foodCost &&
    input.flightCost === DEFAULT_BUDGET_INPUT.flightCost &&
    input.otherCost === DEFAULT_BUDGET_INPUT.otherCost &&
    input.budgetLimit === DEFAULT_BUDGET_INPUT.budgetLimit
  )
}

function getPercentage(value: number, total: number) {
  return total === 0 ? 0 : (value / total) * 100
}

function getBudgetStatus(total: number, budgetLimit: number): BudgetTarget {
  const usagePercentage = budgetLimit === 0 ? 0 : (total / budgetLimit) * 100
  const remaining = Math.max(budgetLimit - total, 0)
  const overBudget = Math.max(total - budgetLimit, 0)

  if (budgetLimit === 0) {
    return {
      limit: budgetLimit,
      used: total,
      remaining,
      overBudget,
      usagePercentage,
      status: 'unset',
      statusLabel: '尚未设置目标',
      description: '设置预算上限后，可以查看剩余额度和超支情况。',
    }
  }

  if (total > budgetLimit) {
    return {
      limit: budgetLimit,
      used: total,
      remaining,
      overBudget,
      usagePercentage,
      status: 'over-budget',
      statusLabel: '预算超支',
      description: '预计支出已经超过预算目标，需要重点控制大额项目。',
    }
  }

  if (total > budgetLimit * 0.8) {
    return {
      limit: budgetLimit,
      used: total,
      remaining,
      overBudget,
      usagePercentage,
      status: 'near-limit',
      statusLabel: '接近预算',
      description: '预计支出接近预算上限，建议保留应急空间。',
    }
  }

  return {
    limit: budgetLimit,
    used: total,
    remaining,
    overBudget,
    usagePercentage,
    status: 'comfortable',
    statusLabel: '预算充足',
    description: '当前预计支出距离预算上限仍有余量。',
  }
}

function getLargestCostFocus(details: BudgetDetails) {
  const costs = [
    { label: '住宿', percentage: details.hotelPercentage },
    { label: '餐饮', percentage: details.foodPercentage },
    { label: '机票', percentage: details.flightPercentage },
    { label: '其他费用', percentage: details.otherPercentage },
  ]
  const largest = costs.reduce((current, next) =>
    next.percentage > current.percentage ? next : current,
  )

  return `${largest.label}占总支出的${largest.percentage.toFixed(1)}%。`
}

export function calculateBudget(input: BudgetInput): BudgetDetails {
  const safeInput = sanitizeBudgetInput(input)
  const travelDays = toMinimumNumber(safeInput.days, 1)
  const safeHotelCost = toMinimumNumber(safeInput.hotelCost, 0)
  const safeFoodCost = toMinimumNumber(safeInput.foodCost, 0)
  const safeFlightCost = toMinimumNumber(safeInput.flightCost, 0)
  const safeOtherCost = toMinimumNumber(safeInput.otherCost, 0)
  const safeBudgetLimit = toMinimumNumber(safeInput.budgetLimit, 0)
  const hotelTotal = safeHotelCost * Math.max(travelDays - 1, 0)
  const foodTotal = safeFoodCost * travelDays
  const total = hotelTotal + foodTotal + safeFlightCost + safeOtherCost
  const detailsWithoutTarget = {
    travelDays,
    hotelTotal,
    foodTotal,
    flightTotal: safeFlightCost,
    otherTotal: safeOtherCost,
    total,
    dailyBudget: total / travelDays,
    hotelPercentage: getPercentage(hotelTotal, total),
    foodPercentage: getPercentage(foodTotal, total),
    flightPercentage: getPercentage(safeFlightCost, total),
    otherPercentage: getPercentage(safeOtherCost, total),
  }

  return {
    ...detailsWithoutTarget,
    target: getBudgetStatus(total, safeBudgetLimit),
  }
}

function getRating(status: BudgetStatus) {
  if (status === 'over-budget') {
    return '★★☆☆☆'
  }

  if (status === 'near-limit') {
    return '★★★★☆'
  }

  if (status === 'unset') {
    return '☆☆☆☆☆'
  }

  return '★★★★★'
}

export function analyzeBudget(details: BudgetDetails): BudgetAnalysisResult {
  const suggestions = ['建议至少保留10%的应急资金']

  if (details.total === 0) {
    return {
      rating: '☆☆☆☆☆',
      status: '等待填写预算',
      conclusion: '先选择一个旅行方案，或手动填写你的预算。',
      attention: '当前预计支出为0%。',
      suggestions: ['选择一个快速方案开始估算', '填写费用后点击更新预算结果'],
    }
  }

  if (details.target.status === 'over-budget') {
    suggestions.push('优先检查住宿、机票和其他费用中的大额支出')
  } else if (details.target.status === 'near-limit') {
    suggestions.push('当前预算接近上限，建议减少非必要支出')
  } else if (details.target.status === 'unset') {
    suggestions.push('设置总预算上限后，可以查看剩余额度和超支情况')
  }

  if (details.hotelPercentage > 40) {
    suggestions.push('住宿占比高，可以尝试青旅、连锁酒店或提前预订')
  }

  if (details.foodPercentage > 30) {
    suggestions.push('餐饮占比高，可以适当使用超市和便利店')
  }

  if (details.flightPercentage > 40) {
    suggestions.push('机票占比高，提前关注促销和不同出发城市')
  }

  if (details.otherPercentage > 30) {
    suggestions.push('其他费用占比高，建议拆分门票、交通和购物预算')
  }

  if (suggestions.length === 1) {
    suggestions.push('提前预订交通和住宿', '为门票和当地交通预留额外预算')
  }

  return {
    rating: getRating(details.target.status),
    status: details.target.statusLabel,
    conclusion:
      details.target.status === 'unset'
        ? details.target.description
        : `当前预计花费已达到预算目标的${details.target.usagePercentage.toFixed(
            1,
          )}%。`,
    attention: getLargestCostFocus(details),
    suggestions: suggestions.slice(0, 3),
  }
}
