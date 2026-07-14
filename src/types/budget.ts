export type BudgetInput = {
  days: string
  hotelCost: string
  foodCost: string
  flightCost: string
  localTransportCost: string
  activityCost: string
  visaInsuranceCost: string
  shoppingReserveCost: string
  budgetLimit: string
}

export type BudgetField = keyof BudgetInput

export type PresetName = '穷游' | '标准' | '舒适' | '豪华'

export type BudgetStatus =
  | 'unset'
  | 'comfortable'
  | 'near-limit'
  | 'over-budget'

export type BudgetTarget = {
  limit: number
  used: number
  remaining: number
  overBudget: number
  usagePercentage: number
  status: BudgetStatus
  statusLabel: string
  description: string
}

export type BudgetDetails = {
  travelDays: number
  hotelTotal: number
  foodTotal: number
  flightTotal: number
  localTransportTotal: number
  activityTotal: number
  visaInsuranceTotal: number
  shoppingReserveTotal: number
  total: number
  dailyBudget: number
  hotelPercentage: number
  foodPercentage: number
  flightPercentage: number
  localTransportPercentage: number
  activityPercentage: number
  visaInsurancePercentage: number
  shoppingReservePercentage: number
  target: BudgetTarget
}

export type BudgetAnalysisResult = {
  rating: string
  status: string
  conclusion: string
  attention: string
  suggestions: string[]
}

export type PresetConfig = {
  name: PresetName
  description: string
  targetRate: number
  ratios: {
    hotel: number
    food: number
    flight: number
    localTransport: number
    activity: number
    visaInsurance: number
    shoppingReserve: number
  }
}

export type GeneratedPresetPlan = {
  name: PresetName
  description: string
  targetTotal: number
  dailyAverage: number
  hotelPerNight: number
  foodPerDay: number
  flightCost: number
  localTransportCost: number
  activityCost: number
  visaInsuranceCost: number
  shoppingReserveCost: number
  activityTransportTotal: number
  nights: number
  values: Pick<
    BudgetInput,
    | 'hotelCost'
    | 'foodCost'
    | 'flightCost'
    | 'localTransportCost'
    | 'activityCost'
    | 'visaInsuranceCost'
    | 'shoppingReserveCost'
  >
}

export type StoredBudgetState = {
  schemaVersion: 4
  input: BudgetInput
  selectedPresetName: PresetName | null
  isManuallyAdjusted: boolean
}
