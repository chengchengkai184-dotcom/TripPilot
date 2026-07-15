export type ApiTravelPace = 'relaxed' | 'balanced' | 'intensive'

export type GenerateItineraryRequest = {
  destination: string
  startDate: string
  days: number
  travelers: number
  budget: number
  pace: ApiTravelPace
  preferences: string[]
  additionalRequirements: string
  budgetContext?: {
    hotel: number
    food: number
    flight: number
    localTransport: number
    activities: number
    visaInsurance: number
    shoppingReserve: number
  }
}

export type ApiErrorCode =
  | 'VALIDATION_ERROR'
  | 'MISSING_API_KEY'
  | 'OUTLINE_TRUNCATED'
  | 'DEEPSEEK_RATE_LIMIT'
  | 'DEEPSEEK_BALANCE'
  | 'DEEPSEEK_TIMEOUT'
  | 'DEEPSEEK_NETWORK'
  | 'DEEPSEEK_JSON_ERROR'
  | 'DEEPSEEK_TRUNCATED'
  | 'SERVER_ERROR'

export type ApiErrorResponse = {
  success: false
  error: {
    code: ApiErrorCode
    message: string
  }
}

export type ApiSuccessResponse<T> = {
  success: true
  data: T
}

type ItineraryActivity = {
  title: string
  description: string
  duration: string
  transport: string
}

type DailyBudget = {
  accommodation: number
  food: number
  transport: number
  activities: number
  other: number
  total: number
}

type DailyItinerary = {
  day: number
  date: string
  theme: string
  area: string
  morning: ItineraryActivity
  afternoon: ItineraryActivity
  evening: ItineraryActivity
  meals: {
    breakfast: string
    lunch: string
    dinner: string
  }
  estimatedBudget: DailyBudget
  photography: {
    recommendedTime: string
    recommendedLocation: string
    suggestion: string
  }
  tips: string[]
  verificationRequired: string[]
}

export type ItineraryCityStay = {
  name: string
  days: number
  reason: string
}

export type DayOutline = {
  day: number
  date: string
  city: string
  theme: string
  mainAreas: string[]
  targetBudget: number
}

export type ItineraryOutline = {
  tripTitle: string
  destination: string
  cities: ItineraryCityStay[]
  route: string[]
  overview: string
  budgetPlan: {
    accommodation: number
    food: number
    transport: number
    activities: number
    other: number
    total: number
  }
  dayOutlines: DayOutline[]
  warning: string
  verificationNotice: string
  generatedAt: string
  model: string
}

export type GenerateItineraryDaysRequest = {
  tripContext: ItineraryOutline
  days: DayOutline[]
  userInput: GenerateItineraryRequest
}

export type AiGeneratedItinerary = {
  tripTitle: string
  destination: string
  startDate: string
  days: number
  travelers: number
  budget: number
  averageDailyBudget: number
  pace: '轻松' | '适中' | '紧凑'
  preferences: string[]
  notes: string
  summary: {
    overview: string
    route: string[]
    budgetAssessment: string
    warning: string
    verificationNotice: string
  }
  dailyPlans: DailyItinerary[]
  budgetSummary: {
    accommodation: number
    food: number
    transport: number
    activities: number
    other: number
    estimatedTotal: number
    userBudget: number
    difference: number
  }
  generatedAt: string
  model: string
  source: 'deepseek'
}

const paceValues: ApiTravelPace[] = ['relaxed', 'balanced', 'intensive']
const verificationNotice =
  '部分营业时间、价格和交通信息可能变化，请在出发前通过官方渠道核验。'
const allowedTopLevelKeys = [
  'tripTitle',
  'destination',
  'summary',
  'days',
  'budgetSummary',
]
const allowedOutlineKeys = [
  'tripTitle',
  'destination',
  'cities',
  'route',
  'overview',
  'dayOutlines',
  'warning',
]
const allowedDaysKeys = ['days']

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function toStringValue(value: unknown, fallback = '') {
  return typeof value === 'string' ? value : fallback
}

function toFiniteNumber(value: unknown, fallback = 0) {
  const numberValue = Number(value)

  return Number.isFinite(numberValue) ? numberValue : fallback
}

function toSafeMoney(value: unknown) {
  return Math.max(toFiniteNumber(value), 0)
}

function toStringArray(value: unknown) {
  if (!Array.isArray(value)) {
    return []
  }

  return value.filter((item): item is string => typeof item === 'string')
}

function validateMoneyContext(value: unknown) {
  if (!isRecord(value)) {
    return undefined
  }

  return {
    hotel: toSafeMoney(value.hotel),
    food: toSafeMoney(value.food),
    flight: toSafeMoney(value.flight),
    localTransport: toSafeMoney(value.localTransport),
    activities: toSafeMoney(value.activities),
    visaInsurance: toSafeMoney(value.visaInsurance),
    shoppingReserve: toSafeMoney(value.shoppingReserve),
  }
}

export function validateRequestBody(body: unknown): {
  data?: GenerateItineraryRequest
  error?: string
} {
  if (!isRecord(body)) {
    return { error: '请求内容格式不正确。' }
  }

  const destination = toStringValue(body.destination).trim()
  const startDate = toStringValue(body.startDate)
  const days = Math.trunc(toFiniteNumber(body.days))
  const travelers = Math.trunc(toFiniteNumber(body.travelers))
  const budget = toFiniteNumber(body.budget)
  const pace = body.pace
  const preferences = toStringArray(body.preferences)
  const additionalRequirements = toStringValue(body.additionalRequirements)

  if (destination === '') {
    return { error: '请填写目的地。' }
  }

  if (days < 1 || days > 30) {
    return { error: '旅行天数必须在1至30天之间。' }
  }

  if (travelers < 1 || travelers > 20) {
    return { error: '出行人数必须在1至20人之间。' }
  }

  if (!Number.isFinite(budget) || budget < 0) {
    return { error: '总预算不能为负数。' }
  }

  if (!paceValues.includes(pace as ApiTravelPace)) {
    return { error: '旅行节奏不正确。' }
  }

  if (!Array.isArray(body.preferences)) {
    return { error: '旅行偏好必须是数组。' }
  }

  if (additionalRequirements.length > 1000) {
    return { error: '补充要求最多1000个字符。' }
  }

  return {
    data: {
      destination,
      startDate,
      days,
      travelers,
      budget,
      pace: pace as ApiTravelPace,
      preferences,
      additionalRequirements,
      budgetContext: validateMoneyContext(body.budgetContext),
    },
  }
}

function normalizeDayOutline(value: unknown, index: number): DayOutline {
  if (!isRecord(value)) {
    throw new Error(`第${index + 1}天骨架格式不正确。`)
  }

  if (Math.trunc(toFiniteNumber(value.day)) !== index + 1) {
    throw new Error(`第${index + 1}天骨架编号不连续。`)
  }

  return {
    day: index + 1,
    date: toStringValue(value.date),
    city: toStringValue(value.city),
    theme: toStringValue(value.theme),
    mainAreas: [],
    targetBudget: 0,
  }
}

function allocateTargetBudgets(days: number, budget: number) {
  if (days <= 0) {
    return []
  }

  if (budget <= 0) {
    return Array.from({ length: days }, () => 0)
  }

  const baseBudget = Math.floor(budget / days)
  const budgets = Array.from({ length: days }, () => baseBudget)
  const usedBudget = baseBudget * days

  budgets[budgets.length - 1] += budget - usedBudget

  return budgets
}

function buildSimpleBudgetPlan(days: number, budget: number) {
  const total = toSafeMoney(budget)

  return {
    accommodation: 0,
    food: 0,
    transport: 0,
    activities: 0,
    other: total,
    total: days > 0 ? total : 0,
  }
}

function normalizeOutlineLike(value: unknown): ItineraryOutline | null {
  if (!isRecord(value) || !Array.isArray(value.dayOutlines)) {
    return null
  }

  return {
    tripTitle: toStringValue(value.tripTitle),
    destination: toStringValue(value.destination),
    cities: Array.isArray(value.cities)
      ? value.cities.filter(isRecord).map((city) => ({
          name: toStringValue(city.name),
          days: Math.max(Math.trunc(toFiniteNumber(city.days)), 0),
          reason: '',
        }))
      : [],
    route: toStringArray(value.route),
    overview: toStringValue(value.overview),
    budgetPlan: normalizeBudgetPlan(value.budgetPlan),
    dayOutlines: value.dayOutlines.map(normalizeDayOutline),
    warning: toStringValue(value.warning),
    verificationNotice: toStringValue(value.verificationNotice, verificationNotice),
    generatedAt: toStringValue(value.generatedAt),
    model: toStringValue(value.model),
  }
}

function normalizeBudgetPlan(value: unknown) {
  if (!isRecord(value)) {
    return {
      accommodation: 0,
      food: 0,
      transport: 0,
      activities: 0,
      other: 0,
      total: 0,
    }
  }

  const accommodation = toSafeMoney(value.accommodation)
  const food = toSafeMoney(value.food)
  const transport = toSafeMoney(value.transport)
  const activities = toSafeMoney(value.activities)
  const other = toSafeMoney(value.other)
  const total = toSafeMoney(value.total)

  return {
    accommodation,
    food,
    transport,
    activities,
    other,
    total:
      total > 0 ? total : accommodation + food + transport + activities + other,
  }
}

export function validateDaysRequestBody(body: unknown): {
  data?: GenerateItineraryDaysRequest
  error?: string
} {
  if (!isRecord(body)) {
    return { error: '请求内容格式不正确。' }
  }

  const userValidation = validateRequestBody(body.userInput)
  const tripContext = normalizeOutlineLike(body.tripContext)

  if (userValidation.error !== undefined || userValidation.data === undefined) {
    return { error: userValidation.error ?? '用户输入无效。' }
  }

  if (tripContext === null) {
    return { error: '行程骨架格式不正确。' }
  }

  if (!Array.isArray(body.days)) {
    return { error: '批次天数必须是数组。' }
  }

  if (body.days.length < 1 || body.days.length > 3) {
    return { error: '每批最多生成3天详情。' }
  }

  const days: DayOutline[] = []

  for (let index = 0; index < body.days.length; index += 1) {
    const day = body.days[index]

    if (!isRecord(day)) {
      return { error: `批次第${index + 1}项格式不正确。` }
    }

    days.push({
      day: Math.max(Math.trunc(toFiniteNumber(day.day)), 1),
      date: toStringValue(day.date),
      city: toStringValue(day.city),
      theme: toStringValue(day.theme),
      mainAreas: toStringArray(day.mainAreas),
      targetBudget: toSafeMoney(day.targetBudget),
    })
  }

  return {
    data: {
      tripContext,
      days,
      userInput: userValidation.data,
    },
  }
}

function normalizeActivity(value: unknown): ItineraryActivity {
  if (!isRecord(value)) {
    return {
      title: '',
      description: '',
      duration: '',
      transport: '',
    }
  }

  return {
    title: toStringValue(value.title),
    description: toStringValue(value.description),
    duration: toStringValue(value.duration),
    transport: toStringValue(value.transport),
  }
}

function normalizeDailyBudget(value: unknown): DailyBudget {
  if (!isRecord(value)) {
    return {
      accommodation: 0,
      food: 0,
      transport: 0,
      activities: 0,
      other: 0,
      total: 0,
    }
  }

  const accommodation = toSafeMoney(value.accommodation)
  const food = toSafeMoney(value.food)
  const transport = toSafeMoney(value.transport)
  const activities = toSafeMoney(value.activities)
  const other = toSafeMoney(value.other)
  const total = toSafeMoney(value.total)

  return {
    accommodation,
    food,
    transport,
    activities,
    other,
    total:
      total > 0 ? total : accommodation + food + transport + activities + other,
  }
}

function normalizeDailyPlan(value: unknown, index: number): DailyItinerary {
  if (!isRecord(value)) {
    throw new Error(`第${index + 1}天行程格式不正确。`)
  }

  if (Math.trunc(toFiniteNumber(value.day)) !== index + 1) {
    throw new Error(`第${index + 1}天编号不连续。`)
  }

  const meals = isRecord(value.meals) ? value.meals : {}
  const photography = isRecord(value.photography) ? value.photography : {}

  return {
    day: index + 1,
    date: toStringValue(value.date),
    theme: toStringValue(value.theme),
    area: toStringValue(value.area),
    morning: normalizeActivity(value.morning),
    afternoon: normalizeActivity(value.afternoon),
    evening: normalizeActivity(value.evening),
    meals: {
      breakfast: toStringValue(meals.breakfast),
      lunch: toStringValue(meals.lunch),
      dinner: toStringValue(meals.dinner),
    },
    estimatedBudget: normalizeDailyBudget(value.estimatedBudget),
    photography: {
      recommendedTime: toStringValue(photography.recommendedTime),
      recommendedLocation: toStringValue(photography.recommendedLocation),
      suggestion: toStringValue(photography.suggestion),
    },
    tips: toStringArray(value.tips),
    verificationRequired: toStringArray(value.verificationRequired),
  }
}

export function normalizeAiOutput(
  output: unknown,
  request: GenerateItineraryRequest,
  model: string,
): AiGeneratedItinerary {
  if (!isRecord(output)) {
    throw new Error('模型输出不是JSON对象。')
  }

  const hasExtraTopLevelKey = Object.keys(output).some(
    (key) => !allowedTopLevelKeys.includes(key),
  )

  if (hasExtraTopLevelKey) {
    throw new Error('模型输出包含额外顶层字段。')
  }

  if (!Array.isArray(output.days)) {
    throw new Error('模型输出缺少days数组。')
  }

  if (output.days.length !== request.days) {
    throw new Error('模型输出天数与输入不一致。')
  }

  const dailyPlans = output.days.map(normalizeDailyPlan)
  const budgetSummary = isRecord(output.budgetSummary)
    ? output.budgetSummary
    : {}
  const accommodation = toSafeMoney(budgetSummary.accommodation)
  const food = toSafeMoney(budgetSummary.food)
  const transport = toSafeMoney(budgetSummary.transport)
  const activities = toSafeMoney(budgetSummary.activities)
  const other = toSafeMoney(budgetSummary.other)
  const estimatedTotal =
    toSafeMoney(budgetSummary.estimatedTotal) ||
    dailyPlans.reduce((sum, plan) => sum + plan.estimatedBudget.total, 0)
  const summary = isRecord(output.summary) ? output.summary : {}

  return {
    tripTitle: toStringValue(output.tripTitle, `${request.destination}旅行行程`),
    destination: toStringValue(output.destination, request.destination),
    startDate: request.startDate,
    days: request.days,
    travelers: request.travelers,
    budget: request.budget,
    averageDailyBudget:
      request.days === 0 ? 0 : Math.round(request.budget / request.days),
    pace:
      request.pace === 'relaxed'
        ? '轻松'
        : request.pace === 'intensive'
          ? '紧凑'
          : '适中',
    preferences: request.preferences,
    notes: request.additionalRequirements,
    summary: {
      overview: toStringValue(summary.overview),
      route: toStringArray(summary.route),
      budgetAssessment: toStringValue(summary.budgetAssessment),
      warning: toStringValue(summary.warning),
      verificationNotice: toStringValue(
        summary.verificationNotice,
        verificationNotice,
      ),
    },
    dailyPlans,
    budgetSummary: {
      accommodation,
      food,
      transport,
      activities,
      other,
      estimatedTotal,
      userBudget: request.budget,
      difference: estimatedTotal - request.budget,
    },
    generatedAt: new Date().toISOString(),
    model,
    source: 'deepseek',
  }
}

export function normalizeOutlineOutput(
  output: unknown,
  request: GenerateItineraryRequest,
  model: string,
): ItineraryOutline {
  if (!isRecord(output)) {
    throw new Error('模型输出不是JSON对象。')
  }

  const hasExtraTopLevelKey = Object.keys(output).some(
    (key) => !allowedOutlineKeys.includes(key),
  )

  if (hasExtraTopLevelKey) {
    throw new Error('骨架输出包含额外顶层字段。')
  }

  if (!Array.isArray(output.dayOutlines)) {
    throw new Error('骨架输出缺少dayOutlines数组。')
  }

  if (output.dayOutlines.length !== request.days) {
    throw new Error('骨架天数与输入不一致。')
  }

  const targetBudgets = allocateTargetBudgets(request.days, request.budget)

  return {
    tripTitle: toStringValue(
      output.tripTitle,
      `${request.destination}旅行行程`,
    ).slice(0, 20),
    destination: toStringValue(output.destination, request.destination),
    cities: Array.isArray(output.cities)
      ? output.cities.filter(isRecord).map((city) => ({
          name: toStringValue(city.name),
          days: Math.max(Math.trunc(toFiniteNumber(city.days)), 0),
          reason: '',
        }))
      : [],
    route: toStringArray(output.route),
    overview: toStringValue(output.overview).slice(0, 80),
    budgetPlan: buildSimpleBudgetPlan(request.days, request.budget),
    dayOutlines: output.dayOutlines.map((day, index) => {
      const outline = normalizeDayOutline(day, index)

      return {
        ...outline,
        theme: outline.theme.slice(0, 15),
        targetBudget: targetBudgets[index] ?? 0,
      }
    }),
    warning: toStringValue(output.warning).slice(0, 80),
    verificationNotice,
    generatedAt: new Date().toISOString(),
    model,
  }
}

export function normalizeDaysOutput(
  output: unknown,
  request: GenerateItineraryDaysRequest,
): { days: DailyItinerary[] } {
  if (!isRecord(output)) {
    throw new Error('模型输出不是JSON对象。')
  }

  const hasExtraTopLevelKey = Object.keys(output).some(
    (key) => !allowedDaysKeys.includes(key),
  )

  if (hasExtraTopLevelKey) {
    throw new Error('每日详情输出包含额外顶层字段。')
  }

  if (!Array.isArray(output.days)) {
    throw new Error('模型输出缺少days数组。')
  }

  if (output.days.length !== request.days.length) {
    throw new Error('每日详情数量与批次不一致。')
  }

  const requestedDays = request.days.map((day) => day.day)
  const days = output.days.map((day, index) => {
    if (!isRecord(day)) {
      throw new Error(`第${index + 1}天详情格式不正确。`)
    }

    if (Math.trunc(toFiniteNumber(day.day)) !== requestedDays[index]) {
      throw new Error('每日详情编号与批次不一致。')
    }

    const normalized = normalizeDailyPlan(
      {
        ...day,
        day: index + 1,
        area: toStringValue(day.city, request.days[index]?.city ?? ''),
      },
      index,
    )

    return {
      ...normalized,
      day: requestedDays[index] ?? normalized.day,
      date: toStringValue(day.date, request.days[index]?.date ?? normalized.date),
      theme: toStringValue(day.theme, request.days[index]?.theme ?? normalized.theme),
      area: toStringValue(day.city, request.days[index]?.city ?? normalized.area),
      meals: {
        breakfast: '',
        lunch: normalized.meals.lunch,
        dinner: normalized.meals.dinner,
      },
      morning: {
        ...normalized.morning,
        duration: '',
      },
      afternoon: {
        ...normalized.afternoon,
        duration: '',
      },
      evening: {
        ...normalized.evening,
        duration: '',
      },
      tips: normalized.tips.slice(0, 3),
      verificationRequired: normalized.verificationRequired.slice(0, 2),
    }
  })

  return { days }
}

export function buildErrorResponse(
  code: ApiErrorCode,
  message: string,
): ApiErrorResponse {
  return {
    success: false,
    error: {
      code,
      message,
    },
  }
}
