import OpenAI from 'openai'
import {
  buildDaysPrompt,
  buildDaysRepairPrompt,
  buildDaysSystemPrompt,
  buildOutlinePrompt,
  buildOutlineRepairPrompt,
  buildOutlineSystemPrompt,
  buildRepairPrompt,
  buildSystemPrompt,
  buildUserPrompt,
} from './prompt.js'
import {
  normalizeAiOutput,
  normalizeDaysOutput,
  normalizeOutlineOutput,
  type AiGeneratedItinerary,
  type ApiErrorCode,
  type GenerateItineraryDaysRequest,
  type GenerateItineraryRequest,
  type ItineraryOutline,
} from './validation.js'

type DeepSeekConfig = {
  apiKey: string
  baseURL: string
  model: string
}

let cachedClient: OpenAI | null = null
let cachedClientKey = ''
let cachedClientBaseUrl = ''

function getClient(config: DeepSeekConfig) {
  if (
    cachedClient === null ||
    cachedClientKey !== config.apiKey ||
    cachedClientBaseUrl !== config.baseURL
  ) {
    cachedClient = new OpenAI({
      apiKey: config.apiKey,
      baseURL: config.baseURL,
    })
    cachedClientKey = config.apiKey
    cachedClientBaseUrl = config.baseURL
  }

  return cachedClient
}

export class DeepSeekError extends Error {
  code: ApiErrorCode
  status: number

  constructor(code: ApiErrorCode, message: string, status = 502) {
    super(message)
    this.name = 'DeepSeekError'
    this.code = code
    this.status = status
  }
}

function parseJsonContent(content: string) {
  try {
    return JSON.parse(content) as unknown
  } catch {
    throw new DeepSeekError(
      'DEEPSEEK_JSON_ERROR',
      'AI返回内容暂时无法解析，请稍后重新尝试。',
    )
  }
}

function toDeepSeekError(error: unknown): DeepSeekError {
  if (error instanceof DeepSeekError) {
    return error
  }

  if (error instanceof OpenAI.APIError) {
    const message = String(error.message).toLowerCase()

    if (error.status === 401) {
      return new DeepSeekError(
        'MISSING_API_KEY',
        'DeepSeek API Key无效或未配置，请检查.env。',
        500,
      )
    }

    if (error.status === 429) {
      return new DeepSeekError(
        'DEEPSEEK_RATE_LIMIT',
        'DeepSeek请求过于频繁，请稍后重试。',
      )
    }

    if (message.includes('balance') || message.includes('insufficient')) {
      return new DeepSeekError(
        'DEEPSEEK_BALANCE',
        'DeepSeek账户余额不足，请检查账户状态。',
      )
    }

    return new DeepSeekError(
      'DEEPSEEK_NETWORK',
      'DeepSeek服务暂时不可用，请稍后重试。',
    )
  }

  if (error instanceof Error && error.name === 'AbortError') {
    return new DeepSeekError(
      'DEEPSEEK_TIMEOUT',
      'AI生成超时，请减少天数或稍后重试。',
    )
  }

  return new DeepSeekError('SERVER_ERROR', '服务端处理失败，请稍后重试。', 500)
}

async function createCompletion(
  client: OpenAI,
  model: string,
  request: GenerateItineraryRequest,
  repairContent?: string,
) {
  const maxTokens = Math.min(16000, Math.max(5000, request.days * 900))

  return client.chat.completions.create(
    {
      model,
      messages: [
        {
          role: 'system',
          content: buildSystemPrompt(),
        },
        {
          role: 'user',
          content:
            repairContent === undefined
              ? buildUserPrompt(request)
              : buildRepairPrompt(repairContent, request),
        },
      ],
      response_format: {
        type: 'json_object',
      },
      temperature: 0.6,
      max_tokens: maxTokens,
    },
    {
      timeout: 90000,
    },
  )
}

async function createJsonCompletion(
  client: OpenAI,
  model: string,
  messages: OpenAI.Chat.Completions.ChatCompletionMessageParam[],
  maxTokens: number,
  timeout: number,
) {
  return client.chat.completions.create(
    {
      model,
      messages,
      response_format: {
        type: 'json_object',
      },
      temperature: 0.55,
      max_tokens: maxTokens,
    },
    {
      timeout,
    },
  )
}

async function getJsonContent(
  client: OpenAI,
  model: string,
  messages: OpenAI.Chat.Completions.ChatCompletionMessageParam[],
  maxTokens: number,
  timeout: number,
  truncatedMessage: string,
) {
  const startedAt = Date.now()
  const response = await createJsonCompletion(
    client,
    model,
    messages,
    maxTokens,
    timeout,
  )
  const choice = response.choices[0]
  const elapsedMs = Date.now() - startedAt

  console.log(
    JSON.stringify({
      stage: 'deepseek',
      model,
      finish_reason: choice?.finish_reason,
      usage: response.usage,
      elapsedMs,
    }),
  )

  if (choice?.finish_reason === 'length') {
    throw new DeepSeekError('DEEPSEEK_TRUNCATED', truncatedMessage)
  }

  const content = choice?.message.content

  if (typeof content !== 'string' || content.trim() === '') {
    throw new DeepSeekError(
      'DEEPSEEK_JSON_ERROR',
      'AI没有返回有效内容，请稍后重试。',
    )
  }

  return content
}

export async function generateDeepSeekItinerary(
  request: GenerateItineraryRequest,
  config: DeepSeekConfig,
): Promise<AiGeneratedItinerary> {
  try {
    const client = getClient(config)
    const firstResponse = await createCompletion(client, config.model, request)
    const firstChoice = firstResponse.choices[0]

    if (firstChoice?.finish_reason === 'length') {
      throw new DeepSeekError(
        'DEEPSEEK_TRUNCATED',
        'AI输出被截断，请减少旅行天数后重试。',
      )
    }

    const firstContent = firstChoice?.message.content

    if (typeof firstContent !== 'string' || firstContent.trim() === '') {
      throw new DeepSeekError(
        'DEEPSEEK_JSON_ERROR',
        'AI没有返回有效内容，请稍后重试。',
      )
    }

    try {
      return normalizeAiOutput(
        parseJsonContent(firstContent),
        request,
        config.model,
      )
    } catch (error) {
      if (
        error instanceof DeepSeekError &&
        error.code !== 'DEEPSEEK_JSON_ERROR'
      ) {
        throw error
      }

      const repairResponse = await createCompletion(
        client,
        config.model,
        request,
        firstContent,
      )
      const repairChoice = repairResponse.choices[0]

      if (repairChoice?.finish_reason === 'length') {
        throw new DeepSeekError(
          'DEEPSEEK_TRUNCATED',
          'AI修复后的输出仍被截断，请减少旅行天数后重试。',
        )
      }

      const repairContent = repairChoice?.message.content

      if (typeof repairContent !== 'string' || repairContent.trim() === '') {
        throw new DeepSeekError(
          'DEEPSEEK_JSON_ERROR',
          'AI没有返回可解析的JSON，请稍后重试。',
        )
      }

      try {
        return normalizeAiOutput(
          parseJsonContent(repairContent),
          request,
          config.model,
        )
      } catch {
        throw new DeepSeekError(
          'DEEPSEEK_JSON_ERROR',
          'AI返回的JSON结构仍不符合要求，请稍后重新尝试。',
        )
      }
    }
  } catch (error) {
    throw toDeepSeekError(error)
  }
}

export async function generateItineraryOutline(
  request: GenerateItineraryRequest,
  config: DeepSeekConfig,
): Promise<ItineraryOutline> {
  try {
    const client = getClient(config)
    const firstContent = await getJsonContent(
      client,
      config.model,
      [
        {
          role: 'system',
          content: buildOutlineSystemPrompt(),
        },
        {
          role: 'user',
          content: buildOutlinePrompt(request),
        },
      ],
      Math.min(7000, Math.max(2500, request.days * 260)),
      60000,
      '路线骨架输出被截断，请减少目的地或天数后重试。',
    )

    try {
      return normalizeOutlineOutput(
        parseJsonContent(firstContent),
        request,
        config.model,
      )
    } catch {
      const repairContent = await getJsonContent(
        client,
        config.model,
        [
          {
            role: 'system',
            content: buildOutlineSystemPrompt(),
          },
          {
            role: 'user',
            content: buildOutlineRepairPrompt(firstContent, request),
          },
        ],
        Math.min(7000, Math.max(2500, request.days * 260)),
        60000,
        '路线骨架修复输出被截断，请减少目的地或天数后重试。',
      )

      try {
        return normalizeOutlineOutput(
          parseJsonContent(repairContent),
          request,
          config.model,
        )
      } catch {
        throw new DeepSeekError(
          'DEEPSEEK_JSON_ERROR',
          'AI返回的路线骨架结构不符合要求，请稍后重试。',
        )
      }
    }
  } catch (error) {
    throw toDeepSeekError(error)
  }
}

export async function generateItineraryDays(
  request: GenerateItineraryDaysRequest,
  config: DeepSeekConfig,
): Promise<{ days: ReturnType<typeof normalizeDaysOutput>['days'] }> {
  try {
    const client = getClient(config)
    const firstContent = await getJsonContent(
      client,
      config.model,
      [
        {
          role: 'system',
          content: buildDaysSystemPrompt(),
        },
        {
          role: 'user',
          content: buildDaysPrompt(request),
        },
      ],
      4500,
      90000,
      '当前批次输出被截断，请重新生成这一批。',
    )

    try {
      return normalizeDaysOutput(parseJsonContent(firstContent), request)
    } catch {
      const repairContent = await getJsonContent(
        client,
        config.model,
        [
          {
            role: 'system',
            content: buildDaysSystemPrompt(),
          },
          {
            role: 'user',
            content: buildDaysRepairPrompt(firstContent, request),
          },
        ],
        4500,
        90000,
        '当前批次修复输出被截断，请重新生成这一批。',
      )

      try {
        return normalizeDaysOutput(parseJsonContent(repairContent), request)
      } catch {
        throw new DeepSeekError(
          'DEEPSEEK_JSON_ERROR',
          'AI返回的每日详情结构不符合要求，请重新生成这一批。',
        )
      }
    }
  } catch (error) {
    throw toDeepSeekError(error)
  }
}
