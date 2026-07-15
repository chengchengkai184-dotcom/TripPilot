import type {
  ApiTravelPace,
  BudgetContext,
  DailyBudget,
  DailyItinerary,
  DayOutline,
  GenerateItineraryPayload,
  GenerateItineraryResponse,
  GeneratedItinerary,
  ItineraryActivity,
  ItineraryBudgetSummary,
  ItineraryFieldErrors,
  ItineraryInput,
  ItineraryOutline,
  ItinerarySummary,
  StoredItineraryState,
  TravelPace,
  TravelPreference,
} from '../types/itinerary'

const STORAGE_KEY = 'trippilot-itinerary-v1'
const SCHEMA_VERSION = 3

export const TRAVEL_PACES: TravelPace[] = ['轻松', '适中', '紧凑']

export const TRAVEL_PREFERENCES: TravelPreference[] = [
  '摄影',
  '美食',
  '自然风景',
  '历史文化',
  '博物馆',
  '购物',
  '徒步',
  '亲子',
  '夜生活',
]

export const DEFAULT_ITINERARY_INPUT: ItineraryInput = {
  destination: '',
  startDate: '',
  days: '7',
  travelers: '1',
  budget: '10000',
  pace: '适中',
  preferences: [],
  notes: '',
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function toStringValue(value: unknown, fallback: string) {
  return typeof value === 'string' ? value : fallback
}

function toFiniteNumber(value: unknown, fallback = 0) {
  const numberValue = Number(value)

  return Number.isFinite(numberValue) ? numberValue : fallback
}

function toMinimumNumber(value: string, minimum: number) {
  const numberValue = Number(value)

  if (value === '' || Number.isNaN(numberValue)) {
    return minimum
  }

  return Math.max(numberValue, minimum)
}

function toClampedNumber(value: string, minimum: number, maximum: number) {
  return Math.min(toMinimumNumber(value, minimum), maximum)
}

function toPace(value: unknown): TravelPace {
  return TRAVEL_PACES.includes(value as TravelPace)
    ? (value as TravelPace)
    : DEFAULT_ITINERARY_INPUT.pace
}

function toPreferences(value: unknown): TravelPreference[] {
  if (!Array.isArray(value)) {
    return []
  }

  return value.filter((item): item is TravelPreference =>
    TRAVEL_PREFERENCES.includes(item as TravelPreference),
  )
}

function normalizeInput(value: unknown): ItineraryInput {
  if (!isRecord(value)) {
    return DEFAULT_ITINERARY_INPUT
  }

  return {
    destination: toStringValue(
      value.destination,
      DEFAULT_ITINERARY_INPUT.destination,
    ),
    startDate: toStringValue(value.startDate, DEFAULT_ITINERARY_INPUT.startDate),
    days: toStringValue(value.days, DEFAULT_ITINERARY_INPUT.days),
    travelers: toStringValue(value.travelers, DEFAULT_ITINERARY_INPUT.travelers),
    budget: toStringValue(value.budget, DEFAULT_ITINERARY_INPUT.budget),
    pace: toPace(value.pace),
    preferences: toPreferences(value.preferences),
    notes: toStringValue(value.notes, DEFAULT_ITINERARY_INPUT.notes),
  }
}

function formatDate(startDate: string, dayOffset: number) {
  if (startDate === '') {
    return `第${dayOffset + 1}天`
  }

  const date = new Date(`${startDate}T00:00:00`)

  if (Number.isNaN(date.getTime())) {
    return `第${dayOffset + 1}天`
  }

  date.setDate(date.getDate() + dayOffset)

  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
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
    title: toStringValue(value.title, ''),
    description: toStringValue(value.description, ''),
    duration: toStringValue(value.duration, ''),
    transport: toStringValue(value.transport, ''),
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

  return {
    accommodation: Math.max(toFiniteNumber(value.accommodation), 0),
    food: Math.max(toFiniteNumber(value.food), 0),
    transport: Math.max(toFiniteNumber(value.transport), 0),
    activities: Math.max(toFiniteNumber(value.activities), 0),
    other: Math.max(toFiniteNumber(value.other), 0),
    total: Math.max(toFiniteNumber(value.total), 0),
  }
}

function normalizeStringArray(value: unknown) {
  if (!Array.isArray(value)) {
    return []
  }

  return value.filter((item): item is string => typeof item === 'string')
}

function normalizeSummary(value: unknown): ItinerarySummary {
  if (!isRecord(value)) {
    return {
      overview: '',
      route: [],
      budgetAssessment: '',
      warning: '',
      verificationNotice:
        '部分营业时间、价格和交通信息可能变化，请在出发前通过官方渠道核验。',
    }
  }

  return {
    overview: toStringValue(value.overview, ''),
    route: normalizeStringArray(value.route),
    budgetAssessment: toStringValue(value.budgetAssessment, ''),
    warning: toStringValue(value.warning, ''),
    verificationNotice: toStringValue(
      value.verificationNotice,
      '部分营业时间、价格和交通信息可能变化，请在出发前通过官方渠道核验。',
    ),
  }
}

function normalizeBudgetSummary(value: unknown): ItineraryBudgetSummary {
  if (!isRecord(value)) {
    return {
      accommodation: 0,
      food: 0,
      transport: 0,
      activities: 0,
      other: 0,
      estimatedTotal: 0,
      userBudget: 0,
      difference: 0,
    }
  }

  return {
    accommodation: Math.max(toFiniteNumber(value.accommodation), 0),
    food: Math.max(toFiniteNumber(value.food), 0),
    transport: Math.max(toFiniteNumber(value.transport), 0),
    activities: Math.max(toFiniteNumber(value.activities), 0),
    other: Math.max(toFiniteNumber(value.other), 0),
    estimatedTotal: Math.max(toFiniteNumber(value.estimatedTotal), 0),
    userBudget: Math.max(toFiniteNumber(value.userBudget), 0),
    difference: toFiniteNumber(value.difference),
  }
}

function normalizeDayOutline(value: unknown, index: number): DayOutline {
  if (!isRecord(value)) {
    return {
      day: index + 1,
      date: '',
      city: '',
      theme: '',
      mainAreas: [],
      targetBudget: 0,
    }
  }

  return {
    day: Math.max(Math.trunc(toFiniteNumber(value.day, index + 1)), 1),
    date: toStringValue(value.date, ''),
    city: toStringValue(value.city, ''),
    theme: toStringValue(value.theme, ''),
    mainAreas: normalizeStringArray(value.mainAreas),
    targetBudget: Math.max(toFiniteNumber(value.targetBudget), 0),
  }
}

function normalizeOutline(value: unknown): ItineraryOutline | null {
  if (!isRecord(value) || !Array.isArray(value.dayOutlines)) {
    return null
  }

  return {
    tripTitle: toStringValue(value.tripTitle, ''),
    destination: toStringValue(value.destination, ''),
    cities: Array.isArray(value.cities)
      ? value.cities.filter(isRecord).map((city) => ({
          name: toStringValue(city.name, ''),
          days: Math.max(Math.trunc(toFiniteNumber(city.days)), 0),
          reason: toStringValue(city.reason, ''),
        }))
      : [],
    route: normalizeStringArray(value.route),
    overview: toStringValue(value.overview, ''),
    budgetPlan: normalizeDailyBudget(value.budgetPlan),
    dayOutlines: value.dayOutlines.map(normalizeDayOutline),
    warning: toStringValue(value.warning, ''),
    verificationNotice: toStringValue(
      value.verificationNotice,
      '部分营业时间、价格和交通信息可能变化，请在出发前通过官方渠道核验。',
    ),
    generatedAt: toStringValue(value.generatedAt, ''),
    model: toStringValue(value.model, ''),
  }
}

function createOutlineFromItinerary(
  itinerary: Pick<
    GeneratedItinerary,
    | 'tripTitle'
    | 'destination'
    | 'dailyPlans'
    | 'summary'
    | 'budgetSummary'
    | 'generatedAt'
    | 'model'
  >,
): ItineraryOutline {
  const cityNames = Array.from(
    new Set(
      itinerary.dailyPlans
        .map((plan) => plan.area)
        .filter((area) => area.trim() !== ''),
    ),
  )

  return {
    tripTitle: itinerary.tripTitle,
    destination: itinerary.destination,
    cities: cityNames.map((name) => ({
      name,
      days: itinerary.dailyPlans.filter((plan) => plan.area === name).length,
      reason: '由历史行程数据恢复',
    })),
    route: itinerary.summary.route.length > 0 ? itinerary.summary.route : cityNames,
    overview: itinerary.summary.overview,
    budgetPlan: {
      accommodation: itinerary.budgetSummary.accommodation,
      food: itinerary.budgetSummary.food,
      transport: itinerary.budgetSummary.transport,
      activities: itinerary.budgetSummary.activities,
      other: itinerary.budgetSummary.other,
      total: itinerary.budgetSummary.estimatedTotal,
    },
    dayOutlines: itinerary.dailyPlans.map((plan) => ({
      day: plan.day,
      date: plan.date,
      city: plan.area,
      theme: plan.theme,
      mainAreas: plan.area === '' ? [] : [plan.area],
      targetBudget: plan.estimatedBudget.total,
    })),
    warning: itinerary.summary.warning,
    verificationNotice: itinerary.summary.verificationNotice,
    generatedAt: itinerary.generatedAt,
    model: itinerary.model,
  }
}

function completeItineraryShape(
  itinerary: Omit<
    GeneratedItinerary,
    'outline' | 'budgetNote' | 'batchErrors' | 'metrics'
  > &
    Partial<
      Pick<
        GeneratedItinerary,
        'outline' | 'budgetNote' | 'batchErrors' | 'metrics'
      >
    >,
): GeneratedItinerary {
  return {
    ...itinerary,
    outline:
      itinerary.outline ??
      createOutlineFromItinerary({
        tripTitle: itinerary.tripTitle,
        destination: itinerary.destination,
        dailyPlans: itinerary.dailyPlans,
        summary: itinerary.summary,
        budgetSummary: itinerary.budgetSummary,
        generatedAt: itinerary.generatedAt,
        model: itinerary.model,
      }),
    budgetNote: itinerary.budgetNote ?? '',
    batchErrors: itinerary.batchErrors ?? [],
    metrics: itinerary.metrics ?? {
      outlineSeconds: 0,
      dayBatchSeconds: {},
      totalSeconds: 0,
    },
  }
}

function normalizeDailyPlan(value: unknown, index: number): DailyItinerary {
  if (!isRecord(value)) {
    return createEmptyDay(index + 1)
  }

  return {
    day: Math.max(Math.trunc(toFiniteNumber(value.day, index + 1)), 1),
    date: toStringValue(value.date, ''),
    theme: toStringValue(value.theme, ''),
    area: toStringValue(value.area, ''),
    morning: normalizeActivity(value.morning),
    afternoon: normalizeActivity(value.afternoon),
    evening: normalizeActivity(value.evening),
    meals: isRecord(value.meals)
      ? {
          breakfast: toStringValue(value.meals.breakfast, ''),
          lunch: toStringValue(value.meals.lunch, ''),
          dinner: toStringValue(value.meals.dinner, ''),
        }
      : {
          breakfast: '',
          lunch: '',
          dinner: '',
        },
    estimatedBudget: normalizeDailyBudget(value.estimatedBudget),
    photography: isRecord(value.photography)
      ? {
          recommendedTime: toStringValue(value.photography.recommendedTime, ''),
          recommendedLocation: toStringValue(
            value.photography.recommendedLocation,
            '',
          ),
          suggestion: toStringValue(value.photography.suggestion, ''),
        }
      : {
          recommendedTime: '',
          recommendedLocation: '',
          suggestion: '',
        },
    tips: normalizeStringArray(value.tips),
    verificationRequired: normalizeStringArray(value.verificationRequired),
  }
}

function createEmptyDay(day: number): DailyItinerary {
  return {
    day,
    date: '',
    theme: '',
    area: '',
    morning: normalizeActivity(null),
    afternoon: normalizeActivity(null),
    evening: normalizeActivity(null),
    meals: {
      breakfast: '',
      lunch: '',
      dinner: '',
    },
    estimatedBudget: normalizeDailyBudget(null),
    photography: {
      recommendedTime: '',
      recommendedLocation: '',
      suggestion: '',
    },
    tips: [],
    verificationRequired: [],
  }
}

function migratePreviewItinerary(value: Record<string, unknown>): GeneratedItinerary | null {
  if (!Array.isArray(value.dailyPlans)) {
    return null
  }

  const destination = toStringValue(value.destination, '')
  const startDate = toStringValue(value.startDate, '')
  const days = Math.max(Math.trunc(toFiniteNumber(value.days, value.dailyPlans.length)), 1)
  const budget = Math.max(toFiniteNumber(value.budget), 0)
  const dailyPlans = value.dailyPlans.map((item, index): DailyItinerary => {
    if (!isRecord(item)) {
      return createEmptyDay(index + 1)
    }

    const estimatedBudget = Math.max(toFiniteNumber(item.estimatedBudget), 0)

    return {
      day: Math.max(Math.trunc(toFiniteNumber(item.day, index + 1)), 1),
      date: toStringValue(item.date, formatDate(startDate, index)),
      theme: toStringValue(item.theme, '历史演示行程'),
      area: destination,
      morning: {
        title: '上午安排',
        description: toStringValue(item.morning, ''),
        duration: '',
        transport: '',
      },
      afternoon: {
        title: '下午安排',
        description: toStringValue(item.afternoon, ''),
        duration: '',
        transport: '',
      },
      evening: {
        title: '晚上安排',
        description: toStringValue(item.evening, ''),
        duration: '',
        transport: '',
      },
      meals: {
        breakfast: '',
        lunch: toStringValue(item.dining, ''),
        dinner: '',
      },
      estimatedBudget: {
        accommodation: 0,
        food: 0,
        transport: 0,
        activities: 0,
        other: estimatedBudget,
        total: estimatedBudget,
      },
      photography: {
        recommendedTime: '',
        recommendedLocation: '',
        suggestion: toStringValue(item.photoTip, ''),
      },
      tips: [toStringValue(item.notes, '')].filter(Boolean),
      verificationRequired: ['历史演示数据，出发前请重新核验。'],
    }
  })

  return completeItineraryShape({
    tripTitle: `${destination || 'TripPilot'}历史演示行程`,
    destination,
    startDate,
    days,
    travelers: Math.max(Math.trunc(toFiniteNumber(value.travelers, 1)), 1),
    budget,
    averageDailyBudget: days === 0 ? 0 : Math.round(budget / days),
    pace: toPace(value.pace),
    preferences: toPreferences(value.preferences),
    notes: toStringValue(value.notes, ''),
    summary: {
      overview: '这是从 TripPilot Preview 版本保留的历史演示数据。',
      route: [],
      budgetAssessment: '',
      warning: '',
      verificationNotice:
        '部分营业时间、价格和交通信息可能变化，请在出发前通过官方渠道核验。',
    },
    dailyPlans,
    budgetSummary: {
      accommodation: 0,
      food: 0,
      transport: 0,
      activities: 0,
      other: dailyPlans.reduce((sum, plan) => sum + plan.estimatedBudget.total, 0),
      estimatedTotal: dailyPlans.reduce(
        (sum, plan) => sum + plan.estimatedBudget.total,
        0,
      ),
      userBudget: budget,
      difference:
        dailyPlans.reduce((sum, plan) => sum + plan.estimatedBudget.total, 0) -
        budget,
    },
    generatedAt: toStringValue(value.generatedAt, ''),
    model: 'preview-mock',
    source: 'preview',
  })
}

export function normalizeGeneratedItinerary(value: unknown): GeneratedItinerary | null {
  if (!isRecord(value)) {
    return null
  }

  if (!Array.isArray(value.dailyPlans) && Array.isArray(value.days)) {
    const dailyPlans = value.days.map(normalizeDailyPlan)
    return completeItineraryShape({
      tripTitle: toStringValue(value.tripTitle, ''),
      destination: toStringValue(value.destination, ''),
      startDate: toStringValue(value.startDate, ''),
      days: dailyPlans.length,
      travelers: Math.max(Math.trunc(toFiniteNumber(value.travelers, 1)), 1),
      budget: Math.max(toFiniteNumber(value.budget), 0),
      averageDailyBudget: Math.max(toFiniteNumber(value.averageDailyBudget), 0),
      pace: toPace(value.pace),
      preferences: toPreferences(value.preferences),
      notes: toStringValue(value.notes, ''),
      summary: normalizeSummary(value.summary),
      dailyPlans,
      budgetSummary: normalizeBudgetSummary(value.budgetSummary),
      generatedAt: toStringValue(value.generatedAt, ''),
      model: toStringValue(value.model, ''),
      source: value.source === 'preview' ? 'preview' : 'deepseek',
    })
  }

  if (!Array.isArray(value.dailyPlans)) {
    return null
  }

  if (isRecord(value.dailyPlans[0]) && typeof value.dailyPlans[0].morning === 'string') {
    return migratePreviewItinerary(value)
  }

  const dailyPlans = value.dailyPlans.map(normalizeDailyPlan)

  return completeItineraryShape({
    tripTitle: toStringValue(value.tripTitle, ''),
    destination: toStringValue(value.destination, ''),
    startDate: toStringValue(value.startDate, ''),
    days: Math.max(Math.trunc(toFiniteNumber(value.days, dailyPlans.length)), 1),
    travelers: Math.max(Math.trunc(toFiniteNumber(value.travelers, 1)), 1),
    budget: Math.max(toFiniteNumber(value.budget), 0),
    averageDailyBudget: Math.max(toFiniteNumber(value.averageDailyBudget), 0),
    pace: toPace(value.pace),
    preferences: toPreferences(value.preferences),
    notes: toStringValue(value.notes, ''),
    summary: normalizeSummary(value.summary),
    outline: normalizeOutline(value.outline),
    dailyPlans,
    budgetSummary: normalizeBudgetSummary(value.budgetSummary),
    budgetNote: toStringValue(value.budgetNote, ''),
    batchErrors: Array.isArray(value.batchErrors)
      ? value.batchErrors.filter(isRecord).map((error) => ({
          id: toStringValue(error.id, ''),
          startDay: Math.max(Math.trunc(toFiniteNumber(error.startDay)), 1),
          endDay: Math.max(Math.trunc(toFiniteNumber(error.endDay)), 1),
          dayNumbers: Array.isArray(error.dayNumbers)
            ? error.dayNumbers.map((day) =>
                Math.max(Math.trunc(toFiniteNumber(day)), 1),
              )
            : [],
          message: toStringValue(error.message, ''),
        }))
      : [],
    metrics: isRecord(value.metrics)
      ? {
          outlineSeconds: Math.max(toFiniteNumber(value.metrics.outlineSeconds), 0),
          dayBatchSeconds: isRecord(value.metrics.dayBatchSeconds)
            ? Object.fromEntries(
                Object.entries(value.metrics.dayBatchSeconds).map(
                  ([key, seconds]) => [key, Math.max(toFiniteNumber(seconds), 0)],
                ),
              )
            : {},
          totalSeconds: Math.max(toFiniteNumber(value.metrics.totalSeconds), 0),
        }
      : undefined,
    generatedAt: toStringValue(value.generatedAt, ''),
    model: toStringValue(value.model, ''),
    source: value.source === 'preview' ? 'preview' : 'deepseek',
  })
}

export function loadItineraryState(): StoredItineraryState {
  const savedValue = localStorage.getItem(STORAGE_KEY)

  if (savedValue === null) {
    return {
      schemaVersion: SCHEMA_VERSION,
      input: DEFAULT_ITINERARY_INPUT,
      generatedItinerary: null,
      activeModule: 'budget',
    }
  }

  try {
    const parsedValue: unknown = JSON.parse(savedValue)

    if (!isRecord(parsedValue)) {
      return {
        schemaVersion: SCHEMA_VERSION,
        input: DEFAULT_ITINERARY_INPUT,
        generatedItinerary: null,
        activeModule: 'budget',
      }
    }

    return {
      schemaVersion: SCHEMA_VERSION,
      input: normalizeInput(parsedValue.input),
      generatedItinerary: normalizeGeneratedItinerary(
        parsedValue.generatedItinerary,
      ),
      activeModule:
        parsedValue.activeModule === 'itinerary' ? 'itinerary' : 'budget',
    }
  } catch {
    return {
      schemaVersion: SCHEMA_VERSION,
      input: DEFAULT_ITINERARY_INPUT,
      generatedItinerary: null,
      activeModule: 'budget',
    }
  }
}

export function saveItineraryState(
  input: ItineraryInput,
  generatedItinerary: GeneratedItinerary | null,
  activeModule: 'budget' | 'itinerary',
) {
  const nextValue: StoredItineraryState = {
    schemaVersion: SCHEMA_VERSION,
    input,
    generatedItinerary,
    activeModule,
  }

  localStorage.setItem(STORAGE_KEY, JSON.stringify(nextValue))
}

export function sanitizeItineraryInput(input: ItineraryInput): ItineraryInput {
  return {
    ...input,
    days: String(toClampedNumber(input.days, 1, 30)),
    travelers: String(toClampedNumber(input.travelers, 1, 20)),
    budget: String(toMinimumNumber(input.budget, 0)),
    notes: input.notes.slice(0, 1000),
  }
}

export function validateItineraryInput(
  input: ItineraryInput,
): ItineraryFieldErrors {
  const errors: ItineraryFieldErrors = {}
  const dayNumber = Number(input.days)
  const travelerNumber = Number(input.travelers)
  const budgetNumber = Number(input.budget)

  if (input.destination.trim() === '') {
    errors.destination = '请填写目的地'
  }

  if (input.days === '' || Number.isNaN(dayNumber) || dayNumber < 1) {
    errors.days = '旅行天数至少为1'
  } else if (dayNumber > 30) {
    errors.days = '旅行天数最多支持30天'
  }

  if (
    input.travelers === '' ||
    Number.isNaN(travelerNumber) ||
    travelerNumber < 1
  ) {
    errors.travelers = '出行人数至少为1'
  } else if (travelerNumber > 20) {
    errors.travelers = '出行人数最多支持20人'
  }

  if (Number.isNaN(budgetNumber) || budgetNumber < 0) {
    errors.budget = '总预算不能为负数'
  }

  if (input.preferences.length === 0) {
    errors.preferences = '请至少选择一个旅行偏好'
  }

  if (input.notes.length > 1000) {
    errors.notes = '补充要求最多1000个字符'
  }

  return errors
}

export function toApiPace(pace: TravelPace): ApiTravelPace {
  if (pace === '轻松') {
    return 'relaxed'
  }

  if (pace === '紧凑') {
    return 'intensive'
  }

  return 'balanced'
}

export function buildGenerateItineraryPayload(
  input: ItineraryInput,
  budgetContext?: BudgetContext,
): GenerateItineraryPayload {
  const safeInput = sanitizeItineraryInput(input)
  const payload: GenerateItineraryPayload = {
    destination: safeInput.destination.trim(),
    startDate: safeInput.startDate,
    days: Math.trunc(toClampedNumber(safeInput.days, 1, 30)),
    travelers: Math.trunc(toClampedNumber(safeInput.travelers, 1, 20)),
    budget: toMinimumNumber(safeInput.budget, 0),
    pace: toApiPace(safeInput.pace),
    preferences: safeInput.preferences,
    additionalRequirements: safeInput.notes.trim(),
  }

  if (budgetContext !== undefined) {
    payload.budgetContext = budgetContext
  }

  return payload
}

async function parseLegacyApiResponse<T>(response: Response): Promise<T> {
  const body = await response.text()

  if (body.trim() === '') {
    throw new Error('服务器返回了空响应，请检查后端日志。')
  }

  try {
    return JSON.parse(body) as T
  } catch {
    throw new Error('服务器返回了无法解析的数据。')
  }
}

export async function requestGeneratedItinerary(
  input: ItineraryInput,
  budgetContext?: BudgetContext,
): Promise<GeneratedItinerary> {
  const response = await fetch('/api/generate-itinerary', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(buildGenerateItineraryPayload(input, budgetContext)),
  })
  const result = await parseLegacyApiResponse<GenerateItineraryResponse>(response)

  if (!response.ok || result.success === false) {
    throw new Error(
      result.success === false
        ? result.error.message
        : '行程生成失败，请稍后重试。',
    )
  }

  return normalizeGeneratedItinerary(result.data) ?? result.data
}
