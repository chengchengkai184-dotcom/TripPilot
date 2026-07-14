export type TravelPace = '轻松' | '适中' | '紧凑'

export type ApiTravelPace = 'relaxed' | 'balanced' | 'intensive'

export type TravelPreference =
  | '摄影'
  | '美食'
  | '自然风景'
  | '历史文化'
  | '博物馆'
  | '购物'
  | '徒步'
  | '亲子'
  | '夜生活'

export type ItineraryInput = {
  destination: string
  startDate: string
  days: string
  travelers: string
  budget: string
  pace: TravelPace
  preferences: TravelPreference[]
  notes: string
}

export type ItineraryFieldErrors = Partial<
  Record<keyof ItineraryInput | 'preferences', string>
>

export type BudgetContext = {
  hotel: number
  food: number
  flight: number
  localTransport: number
  activities: number
  visaInsurance: number
  shoppingReserve: number
}

export type ItineraryActivity = {
  title: string
  description: string
  duration: string
  transport: string
}

export type DailyBudget = {
  accommodation: number
  food: number
  transport: number
  activities: number
  other: number
  total: number
}

export type DailyMeals = {
  breakfast: string
  lunch: string
  dinner: string
}

export type DailyPhotography = {
  recommendedTime: string
  recommendedLocation: string
  suggestion: string
}

export type DailyItinerary = {
  day: number
  date: string
  theme: string
  area: string
  morning: ItineraryActivity
  afternoon: ItineraryActivity
  evening: ItineraryActivity
  meals: DailyMeals
  estimatedBudget: DailyBudget
  photography: DailyPhotography
  tips: string[]
  verificationRequired: string[]
}

export type ItineraryCityStay = {
  name: string
  days: number
  reason: string
}

export type ItineraryBudgetPlan = {
  accommodation: number
  food: number
  transport: number
  activities: number
  other: number
  total: number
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
  budgetPlan: ItineraryBudgetPlan
  dayOutlines: DayOutline[]
  warning: string
  verificationNotice: string
  generatedAt: string
  model: string
}

export type BatchGenerationError = {
  id: string
  startDay: number
  endDay: number
  dayNumbers: number[]
  message: string
}

export type GenerationMetrics = {
  outlineSeconds: number
  dayBatchSeconds: Record<string, number>
  totalSeconds: number
}

export type GenerationProgress = {
  stage:
    | 'idle'
    | 'checking-cache'
    | 'outline'
    | 'outline-complete'
    | 'days'
    | 'budget'
    | 'complete'
    | 'cancelled'
    | 'failed'
  message: string
  completedDays: number
  totalDays: number
  startedAt: number | null
  elapsedSeconds: number
}

export type ItinerarySummary = {
  overview: string
  route: string[]
  budgetAssessment: string
  warning: string
  verificationNotice: string
}

export type ItineraryBudgetSummary = {
  accommodation: number
  food: number
  transport: number
  activities: number
  other: number
  estimatedTotal: number
  userBudget: number
  difference: number
}

export type ItinerarySource = 'deepseek' | 'preview'

export type GeneratedItinerary = {
  tripTitle: string
  destination: string
  startDate: string
  days: number
  travelers: number
  budget: number
  averageDailyBudget: number
  pace: TravelPace
  preferences: TravelPreference[]
  notes: string
  summary: ItinerarySummary
  outline: ItineraryOutline | null
  dailyPlans: DailyItinerary[]
  budgetSummary: ItineraryBudgetSummary
  budgetNote: string
  batchErrors: BatchGenerationError[]
  metrics: GenerationMetrics
  generatedAt: string
  model: string
  source: ItinerarySource
}

export type StoredItineraryState = {
  schemaVersion: 3
  input: ItineraryInput
  generatedItinerary: GeneratedItinerary | null
  activeModule: 'budget' | 'itinerary'
}

export type GenerateItineraryPayload = {
  destination: string
  startDate: string
  days: number
  travelers: number
  budget: number
  pace: ApiTravelPace
  preferences: string[]
  additionalRequirements: string
  budgetContext?: BudgetContext
}

export type GenerateItineraryDaysPayload = {
  tripContext: ItineraryOutline
  days: DayOutline[]
  userInput: GenerateItineraryPayload
}

export type GenerateItinerarySuccessResponse = {
  success: true
  data: GeneratedItinerary
}

export type GenerateOutlineSuccessResponse = {
  success: true
  data: ItineraryOutline
}

export type GenerateDaysSuccessResponse = {
  success: true
  data: {
    days: DailyItinerary[]
  }
}

export type GenerateItineraryErrorResponse = {
  success: false
  error: {
    code: string
    message: string
  }
}

export type GenerateItineraryResponse =
  | GenerateItinerarySuccessResponse
  | GenerateItineraryErrorResponse

export type GenerateOutlineResponse =
  | GenerateOutlineSuccessResponse
  | GenerateItineraryErrorResponse

export type GenerateDaysResponse =
  | GenerateDaysSuccessResponse
  | GenerateItineraryErrorResponse
