import {
  buildGenerateItineraryPayload,
  normalizeGeneratedItinerary,
} from '../utils/itinerary'
import type {
  BudgetContext,
  DailyItinerary,
  DayOutline,
  GenerateDaysResponse,
  GenerateItineraryDaysPayload,
  GenerateOutlineResponse,
  ItineraryInput,
  ItineraryOutline,
} from '../types/itinerary'

async function parseJsonResponse<T>(response: Response): Promise<T> {
  return (await response.json()) as T
}

function toErrorMessage(response: GenerateOutlineResponse | GenerateDaysResponse) {
  return response.success === false
    ? response.error.message
    : '行程生成失败，请稍后重试。'
}

export async function requestItineraryOutline(
  input: ItineraryInput,
  budgetContext?: BudgetContext,
  signal?: AbortSignal,
): Promise<ItineraryOutline> {
  const response = await fetch('/api/generate-itinerary-outline', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(buildGenerateItineraryPayload(input, budgetContext)),
    signal,
  })
  const result = await parseJsonResponse<GenerateOutlineResponse>(response)

  if (!response.ok || result.success === false) {
    throw new Error(toErrorMessage(result))
  }

  return result.data
}

export async function requestItineraryDays(
  input: ItineraryInput,
  outline: ItineraryOutline,
  days: DayOutline[],
  budgetContext?: BudgetContext,
  signal?: AbortSignal,
): Promise<DailyItinerary[]> {
  const payload: GenerateItineraryDaysPayload = {
    tripContext: outline,
    days,
    userInput: buildGenerateItineraryPayload(input, budgetContext),
  }
  const response = await fetch('/api/generate-itinerary-days', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
    signal,
  })
  const result = await parseJsonResponse<GenerateDaysResponse>(response)

  if (!response.ok || result.success === false) {
    throw new Error(toErrorMessage(result))
  }

  return result.data.days
}

export { normalizeGeneratedItinerary }
