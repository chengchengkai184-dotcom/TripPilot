import cors from 'cors'
import dotenv from 'dotenv'
import express from 'express'
import {
  generateDeepSeekItinerary,
  generateItineraryDays,
  generateItineraryOutline,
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
app.use(express.json({ limit: '1mb' }))

app.get('/api/health', (_request, response) => {
  response.json({
    success: true,
    service: 'TripPilot API',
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
  if (error instanceof DeepSeekError) {
    response.status(error.status).json(buildErrorResponse(error.code, error.message))
    return
  }

  response
    .status(500)
    .json(buildErrorResponse('SERVER_ERROR', '服务端处理失败，请稍后重试。'))
}

app.post('/api/generate-itinerary-outline', async (request, response) => {
  const validation = validateRequestBody(request.body)

  if (validation.error !== undefined || validation.data === undefined) {
    response
      .status(400)
      .json(buildErrorResponse('VALIDATION_ERROR', validation.error ?? '请求无效。'))
    return
  }

  const config = getDeepSeekConfig(response)

  if (config === null) {
    return
  }

  try {
    const outline = await generateItineraryOutline(validation.data, config)
    const result: ApiSuccessResponse<typeof outline> = {
      success: true,
      data: outline,
    }

    response.json(result)
  } catch (error) {
    handleApiError(error, response)
  }
})

app.post('/api/generate-itinerary-days', async (request, response) => {
  const validation = validateDaysRequestBody(request.body)

  if (validation.error !== undefined || validation.data === undefined) {
    response
      .status(400)
      .json(buildErrorResponse('VALIDATION_ERROR', validation.error ?? '请求无效。'))
    return
  }

  const config = getDeepSeekConfig(response)

  if (config === null) {
    return
  }

  try {
    const days = await generateItineraryDays(validation.data, config)
    const result: ApiSuccessResponse<typeof days> = {
      success: true,
      data: days,
    }

    response.json(result)
  } catch (error) {
    handleApiError(error, response)
  }
})

app.post('/api/generate-itinerary', async (request, response) => {
  const validation = validateRequestBody(request.body)

  if (validation.error !== undefined || validation.data === undefined) {
    response
      .status(400)
      .json(buildErrorResponse('VALIDATION_ERROR', validation.error ?? '请求无效。'))
    return
  }

  const config = getDeepSeekConfig(response)

  if (config === null) {
    return
  }

  try {
    const itinerary = await generateDeepSeekItinerary(validation.data, config)
    const result: ApiSuccessResponse<typeof itinerary> = {
      success: true,
      data: itinerary,
    }

    response.json(result)
  } catch (error) {
    handleApiError(error, response)
  }
})

app.listen(port, () => {
  console.log(`TripPilot API server is running on http://localhost:${port}`)
  console.log(`DeepSeek baseURL: ${baseURL}`)
  console.log(`DeepSeek model: ${model}`)
  if (process.env.DEEPSEEK_API_KEY === undefined) {
    console.log('DEEPSEEK_API_KEY is not configured. AI requests will be rejected.')
  }
})
