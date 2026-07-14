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
      hotel: 0.22,
      food: 0.14,
      flight: 0.32,
      localTransport: 0.1,
      activity: 0.07,
      visaInsurance: 0.05,
      shoppingReserve: 0.1,
    },
  },
  {
    name: '标准',
    description: '兼顾价格与体验',
    targetRate: 0.8,
    ratios: {
      hotel: 0.28,
      food: 0.18,
      flight: 0.28,
      localTransport: 0.09,
      activity: 0.07,
      visaInsurance: 0.04,
      shoppingReserve: 0.06,
    },
  },
  {
    name: '舒适',
    description: '住宿和餐饮更从容',
    targetRate: 0.92,
    ratios: {
      hotel: 0.35,
      food: 0.2,
      flight: 0.23,
      localTransport: 0.08,
      activity: 0.07,
      visaInsurance: 0.03,
      shoppingReserve: 0.04,
    },
  },
  {
    name: '豪华',
    description: '优先体验与品质',
    targetRate: 1,
    ratios: {
      hotel: 0.42,
      food: 0.23,
      flight: 0.18,
      localTransport: 0.07,
      activity: 0.05,
      visaInsurance: 0.02,
      shoppingReserve: 0.03,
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
    localTransportCost: sanitizeCostInput(input.localTransportCost),
    activityCost: sanitizeCostInput(input.activityCost),
    visaInsuranceCost: sanitizeCostInput(input.visaInsuranceCost),
    shoppingReserveCost: sanitizeCostInput(input.shoppingReserveCost),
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
  const localTransportCost = Math.max(
    Math.round(targetTotal * preset.ratios.localTransport),
    0,
  )
  const activityCost = Math.max(
    Math.round(targetTotal * preset.ratios.activity),
    0,
  )
  const visaInsuranceCost = Math.max(
    Math.round(targetTotal * preset.ratios.visaInsurance),
    0,
  )
  const hotelPerNight =
    nights === 0 ? 0 : Math.max(Math.round(hotelBudget / nights), 0)
  const foodPerDay = Math.max(Math.round(foodBudget / travelDays), 0)
  const finalHotelTotal = hotelPerNight * nights
  const finalFoodTotal = foodPerDay * travelDays
  const shoppingReserveCost = Math.max(
    targetTotal -
      finalHotelTotal -
      finalFoodTotal -
      flightCost -
      localTransportCost -
      activityCost -
      visaInsuranceCost,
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
    localTransportCost,
    activityCost,
    visaInsuranceCost,
    shoppingReserveCost,
    activityTransportTotal: localTransportCost + activityCost,
    nights,
    values: {
      hotelCost: String(hotelPerNight),
      foodCost: String(foodPerDay),
      flightCost: String(flightCost),
      localTransportCost: String(localTransportCost),
      activityCost: String(activityCost),
      visaInsuranceCost: String(visaInsuranceCost),
      shoppingReserveCost: String(shoppingReserveCost),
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
    localTransportCost: '',
    activityCost: '',
    visaInsuranceCost: '',
    shoppingReserveCost: '',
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
    input.localTransportCost === DEFAULT_BUDGET_INPUT.localTransportCost &&
    input.activityCost === DEFAULT_BUDGET_INPUT.activityCost &&
    input.visaInsuranceCost === DEFAULT_BUDGET_INPUT.visaInsuranceCost &&
    input.shoppingReserveCost === DEFAULT_BUDGET_INPUT.shoppingReserveCost &&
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
    { label: '往返机票', percentage: details.flightPercentage },
    { label: '当地交通', percentage: details.localTransportPercentage },
    { label: '门票与活动', percentage: details.activityPercentage },
    { label: '签证与保险', percentage: details.visaInsurancePercentage },
    { label: '购物及备用', percentage: details.shoppingReservePercentage },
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
  const safeLocalTransportCost = toMinimumNumber(
    safeInput.localTransportCost,
    0,
  )
  const safeActivityCost = toMinimumNumber(safeInput.activityCost, 0)
  const safeVisaInsuranceCost = toMinimumNumber(
    safeInput.visaInsuranceCost,
    0,
  )
  const safeShoppingReserveCost = toMinimumNumber(
    safeInput.shoppingReserveCost,
    0,
  )
  const safeBudgetLimit = toMinimumNumber(safeInput.budgetLimit, 0)
  const hotelTotal = safeHotelCost * Math.max(travelDays - 1, 0)
  const foodTotal = safeFoodCost * travelDays
  const total =
    hotelTotal +
    foodTotal +
    safeFlightCost +
    safeLocalTransportCost +
    safeActivityCost +
    safeVisaInsuranceCost +
    safeShoppingReserveCost
  const detailsWithoutTarget = {
    travelDays,
    hotelTotal,
    foodTotal,
    flightTotal: safeFlightCost,
    localTransportTotal: safeLocalTransportCost,
    activityTotal: safeActivityCost,
    visaInsuranceTotal: safeVisaInsuranceCost,
    shoppingReserveTotal: safeShoppingReserveCost,
    total,
    dailyBudget: total / travelDays,
    hotelPercentage: getPercentage(hotelTotal, total),
    foodPercentage: getPercentage(foodTotal, total),
    flightPercentage: getPercentage(safeFlightCost, total),
    localTransportPercentage: getPercentage(safeLocalTransportCost, total),
    activityPercentage: getPercentage(safeActivityCost, total),
    visaInsurancePercentage: getPercentage(safeVisaInsuranceCost, total),
    shoppingReservePercentage: getPercentage(safeShoppingReserveCost, total),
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
    suggestions.push('优先检查住宿、机票和补充费用中的大额支出')
  } else if (details.target.status === 'near-limit') {
    suggestions.push('当前预算接近上限，建议减少非必要支出')
  } else if (details.target.status === 'unset') {
    suggestions.push('设置总预算上限后，可以查看剩余额度和超支情况')
  }

  if (details.hotelPercentage > 38) {
    suggestions.push('住宿支出占比较高，可以尝试青旅、连锁酒店或提前预订')
  }

  if (details.foodPercentage > 28) {
    suggestions.push('餐饮预算较高，可以适当使用超市、便利店或包含早餐的住宿')
  }

  if (details.flightPercentage > 35) {
    suggestions.push('往返交通占比较高，可以关注不同出发城市、促销机票或中转方案')
  }

  if (details.localTransportPercentage > 18) {
    suggestions.push('当地交通费用较高，可以考虑公共交通卡或减少频繁跨城')
  }

  if (details.activityPercentage > 16) {
    suggestions.push('体验项目较多，可以区分必去项目和可选项目')
  }

  if (details.visaInsurancePercentage > 12) {
    suggestions.push('检查是否重复购买保险或是否存在更适合的签证方案')
  }

  if (details.shoppingReservePercentage > 18) {
    suggestions.push('建议为购物设置单独上限，并保留必要应急资金')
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
