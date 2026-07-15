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

type ApiErrorLike = {
  success: false
  error: {
    message: string
  }
}

function isApiErrorLike(value: unknown): value is ApiErrorLike {
  return (
    typeof value === 'object' &&
    value !== null &&
    'success' in value &&
    (value as { success: unknown }).success === false &&
    'error' in value &&
    typeof (value as { error: unknown }).error === 'object' &&
    (value as { error: { message?: unknown } }).error !== null &&
    typeof (value as { error: { message?: unknown } }).error.message ===
      'string'
  )
}

export async function parseApiResponse<T>(response: Response): Promise<T> {
  const body = await response.text()

  if (body.trim() === '') {
    throw new Error('服务器返回了空响应，请检查后端日志。')
  }

  let parsedBody: unknown

  try {
    parsedBody = JSON.parse(body)
  } catch {
    throw new Error('服务器返回了无法解析的数据。')
  }

  if (!response.ok) {
    throw new Error(
      isApiErrorLike(parsedBody)
        ? parsedBody.error.message
        : '服务器请求失败，请稍后重试。',
    )
  }

  return parsedBody as T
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
  const result = await parseApiResponse<GenerateOutlineResponse>(response)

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
  const result = await parseApiResponse<GenerateDaysResponse>(response)

  if (!response.ok || result.success === false) {
    throw new Error(toErrorMessage(result))
  }

  return result.data.days
}

export { normalizeGeneratedItinerary }
