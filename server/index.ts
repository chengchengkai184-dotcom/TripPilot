import cors from 'cors'
import dotenv from 'dotenv'
import express from 'express'
import {
  generateDeepSeekItinerary,
  generateItineraryDays,
  generateItineraryOutline,
  getLastDeepSeekCallMeta,
  DeepSeekError,
} from './deepseek.js'
import {
  buildErrorResponse,
  validateDaysRequestBody,
  validateRequestBody,
  type ApiSuccessResponse,
} from './validation.js'

dotenv.config()

const app = express()
const port = Number(process.env.API_PORT ?? 3001)
const baseURL = process.env.DEEPSEEK_BASE_URL ?? 'https://api.deepseek.com'
const model = process.env.DEEPSEEK_MODEL ?? 'deepseek-v4-flash'

app.use(cors())
app.use((request, response, next) => {
  response.locals.requestId =
    typeof request.headers['x-request-id'] === 'string'
      ? request.headers['x-request-id']
      : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
  next()
})
app.use(express.json({ limit: '1mb' }))

app.get('/api/health', (_request, response) => {
  return response.json({
    success: true,
    service: 'TripPilot API',
    model,
  })
})

function getDeepSeekConfig(response: express.Response) {
  const apiKey = process.env.DEEPSEEK_API_KEY

  if (apiKey === undefined || apiKey.trim() === '') {
    response
      .status(500)
      .json(
        buildErrorResponse(
          'MISSING_API_KEY',
          '服务端未配置DeepSeek API Key，请先在.env中填写DEEPSEEK_API_KEY。',
        ),
      )
    return null
  }

  return {
    apiKey,
    baseURL,
    model,
  }
}

function handleApiError(error: unknown, response: express.Response) {
  const requestId = String(response.locals.requestId ?? 'unknown')

  if (response.headersSent) {
    console.error(`[${requestId}] response already sent`)
    return
  }

  if (error instanceof DeepSeekError) {
    console.error(`[${requestId}] ${error.code}: ${error.message}`)
    response.status(error.status).json(buildErrorResponse(error.code, error.message))
    return
  }

  console.error(
    `[${requestId}] SERVER_ERROR: ${
      error instanceof Error ? error.message : 'unknown error'
    }`,
  )
  response
    .status(500)
    .json(buildErrorResponse('SERVER_ERROR', '服务端处理失败，请稍后重试。'))
}

app.post('/api/generate-itinerary-outline', async (request, response) => {
  try {
    const validation = validateRequestBody(request.body)

    if (validation.error !== undefined || validation.data === undefined) {
      return response
        .status(400)
        .json(
          buildErrorResponse('VALIDATION_ERROR', validation.error ?? '请求无效。'),
        )
    }

    const config = getDeepSeekConfig(response)

    if (config === null) {
      return
    }

    const outline = await generateItineraryOutline(validation.data, config)
    const result: ApiSuccessResponse<typeof outline> = {
      success: true,
      data: outline,
    }

    return response.json(result)
  } catch (error) {
    return handleApiError(error, response)
  }
})

app.post('/api/debug-itinerary-outline', async (request, response) => {
  if (process.env.NODE_ENV === 'production') {
    return response
      .status(404)
      .json(
        buildErrorResponse('VALIDATION_ERROR', '调试接口仅在开发环境可用。'),
      )
  }

  try {
    const validation = validateRequestBody(request.body)

    if (validation.error !== undefined || validation.data === undefined) {
      return response
        .status(400)
        .json(
          buildErrorResponse(
            'VALIDATION_ERROR',
            validation.error ?? '请求无效。',
          ),
        )
    }

    const config = getDeepSeekConfig(response)

    if (config === null) {
      return
    }

    try {
      const outline = await generateItineraryOutline(validation.data, config)
      return response.json({
        success: true,
        data: {
          meta: getLastDeepSeekCallMeta(),
          parsed: {
            tripTitle: outline.tripTitle,
            routeLength: outline.route.length,
            cityCount: outline.cities.length,
            dayOutlineCount: outline.dayOutlines.length,
            warning: outline.warning,
          },
        },
      })
    } catch (error) {
      return handleApiError(error, response)
    }
  } catch (error) {
    return handleApiError(error, response)
  }
})

app.post('/api/generate-itinerary-days', async (request, response) => {
  try {
    const validation = validateDaysRequestBody(request.body)

    if (validation.error !== undefined || validation.data === undefined) {
      return response
        .status(400)
        .json(
          buildErrorResponse('VALIDATION_ERROR', validation.error ?? '请求无效。'),
        )
    }

    const config = getDeepSeekConfig(response)

    if (config === null) {
      return
    }

    const days = await generateItineraryDays(validation.data, config)
    const result: ApiSuccessResponse<typeof days> = {
      success: true,
      data: days,
    }

    return response.json(result)
  } catch (error) {
    return handleApiError(error, response)
  }
})

app.post('/api/generate-itinerary', async (request, response) => {
  try {
    const validation = validateRequestBody(request.body)

    if (validation.error !== undefined || validation.data === undefined) {
      return response
        .status(400)
        .json(
          buildErrorResponse('VALIDATION_ERROR', validation.error ?? '请求无效。'),
        )
    }

    const config = getDeepSeekConfig(response)

    if (config === null) {
      return
    }

    const itinerary = await generateDeepSeekItinerary(validation.data, config)
    const result: ApiSuccessResponse<typeof itinerary> = {
      success: true,
      data: itinerary,
    }

    return response.json(result)
  } catch (error) {
    return handleApiError(error, response)
  }
})

app.use('/api', (_request, response) => {
  return response
    .status(404)
    .json(buildErrorResponse('VALIDATION_ERROR', '接口不存在。'))
})

app.use(
  (
    error: unknown,
    _request: express.Request,
    response: express.Response,
    next: express.NextFunction,
  ) => {
    void next
    const requestId = String(response.locals.requestId ?? 'unknown')

    if (response.headersSent) {
      console.error(`[${requestId}] ERR_HTTP_HEADERS_SENT`)
      return
    }

    console.error(
      `[${requestId}] UNHANDLED_ERROR: ${
        error instanceof Error ? error.message : 'unknown error'
      }`,
    )
    return response
      .status(500)
      .json(buildErrorResponse('SERVER_ERROR', '服务端处理失败，请稍后重试。'))
  },
)

app.listen(port, () => {
  console.log(`TripPilot API server is running on http://localhost:${port}`)
  console.log(`DeepSeek baseURL: ${baseURL}`)
  console.log(`DeepSeek model: ${model}`)
  if (process.env.DEEPSEEK_API_KEY === undefined) {
    console.log('DEEPSEEK_API_KEY is not configured. AI requests will be rejected.')
  }
})
