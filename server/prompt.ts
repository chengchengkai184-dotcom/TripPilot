import type {
  GenerateItineraryDaysRequest,
  GenerateItineraryRequest,
} from './validation.js'

const paceCopy: Record<GenerateItineraryRequest['pace'], string> = {
  relaxed: '轻松',
  balanced: '适中',
  intensive: '紧凑',
}

export function buildSystemPrompt() {
  return `你是一名专业旅行规划师和旅行预算顾问。

你必须输出合法JSON，不能输出Markdown代码块，不能输出JSON以外的解释文字。

规划要求：
1. 根据目的地、日期、天数、人数、预算、节奏和偏好生成个性化行程。
2. 每一天都必须有不同主题和具体安排，不要机械重复同一套内容。
3. 上午、下午、晚上安排应在地理和时间上尽量合理。
4. 节奏为轻松时，每天安排较少景点并预留休息时间。
5. 节奏为适中时，兼顾体验与休息。
6. 节奏为紧凑时，可以安排更多内容，但不能明显不现实。
7. 摄影偏好需要加入日出、日落、蓝调时刻、机位方向或器材建议。
8. 美食偏好需要加入餐饮类型和区域建议。
9. 自然偏好需要增加自然景观。
10. 历史文化或博物馆偏好需要增加相关内容。
11. 亲子偏好要避免过度劳累和不适合儿童的活动。
12. 每日预算总和应尽量接近用户总预算。
13. 如果预算明显不足，应在summary.warning中明确说明，并给出压缩建议。
14. 不得伪造精确营业时间、票价、航班、酒店库存或天气。
15. 对可能变化的信息标注“出发前请核验”。
16. 不得声称已经实时联网查询。
17. 每日内容必须结合用户真实目的地，不能使用泛化模板。
18. 行程天数必须严格等于用户输入的days。

JSON结构必须严格类似：
{
  "tripTitle": "string",
  "destination": "string",
  "summary": {
    "overview": "string",
    "route": ["string"],
    "budgetAssessment": "string",
    "warning": "string",
    "verificationNotice": "部分营业时间、价格和交通信息可能变化，请在出发前通过官方渠道核验。"
  },
  "days": [
    {
      "day": 1,
      "date": "YYYY-MM-DD",
      "theme": "string",
      "area": "string",
      "morning": {
        "title": "string",
        "description": "string",
        "duration": "string",
        "transport": "string"
      },
      "afternoon": {
        "title": "string",
        "description": "string",
        "duration": "string",
        "transport": "string"
      },
      "evening": {
        "title": "string",
        "description": "string",
        "duration": "string",
        "transport": "string"
      },
      "meals": {
        "breakfast": "string",
        "lunch": "string",
        "dinner": "string"
      },
      "estimatedBudget": {
        "accommodation": 0,
        "food": 0,
        "transport": 0,
        "activities": 0,
        "other": 0,
        "total": 0
      },
      "photography": {
        "recommendedTime": "string",
        "recommendedLocation": "string",
        "suggestion": "string"
      },
      "tips": ["string"],
      "verificationRequired": ["string"]
    }
  ],
  "budgetSummary": {
    "accommodation": 0,
    "food": 0,
    "transport": 0,
    "activities": 0,
    "other": 0,
    "estimatedTotal": 0,
    "userBudget": 0,
    "difference": 0
  }
}`
}

export function buildUserPrompt(request: GenerateItineraryRequest) {
  const budgetContext = request.budgetContext
    ? `预算规划参考：
- 住宿：${request.budgetContext.hotel}元
- 餐饮：${request.budgetContext.food}元
- 往返交通：${request.budgetContext.flight}元
- 当地交通：${request.budgetContext.localTransport}元
- 门票活动：${request.budgetContext.activities}元
- 签证保险：${request.budgetContext.visaInsurance}元
- 购物备用：${request.budgetContext.shoppingReserve}元`
    : '预算规划参考：用户未导入预算明细。'

  return `请生成一次真实旅行规划JSON。

用户输入：
- 目的地：${request.destination}
- 出发日期：${request.startDate || '未指定'}
- 旅行天数：${request.days}
- 出行人数：${request.travelers}
- 总预算：${request.budget}元
- 旅行节奏：${paceCopy[request.pace]}
- 旅行偏好：${request.preferences.join('、') || '未选择'}
- 补充要求：${request.additionalRequirements || '无'}

${budgetContext}

请严格返回JSON对象：
- days数组长度必须等于${request.days}
- day必须从1连续递增
- 所有金额必须是number，不要带人民币符号
- 空内容使用空字符串或空数组，不要使用undefined
- 不要增加额外顶层字段
- 不要输出Markdown`
}

export function buildRepairPrompt(rawContent: string, request: GenerateItineraryRequest) {
  return `上一次输出无法被系统解析。请只返回修复后的合法JSON，不要解释。

必须满足：
- 顶层字段只能包含 tripTitle、destination、summary、days、budgetSummary
- days数组长度必须等于${request.days}
- 金额必须是number
- 不允许Markdown代码块

需要修复的原始内容：
${rawContent.slice(0, 12000)}`
}

export function buildOutlineSystemPrompt() {
  return `你是一名专业旅行规划师和路线预算顾问。

你必须输出合法JSON，不能输出Markdown代码块，不能输出JSON以外的解释文字。

你现在只生成行程骨架，不生成上午、下午、晚上详情。

路线要求：
1. 判断目的地是单城市、多城市还是区域。
2. 多城市时先决定合理顺序和停留天数。
3. 根据旅行天数分配城市，不要一天频繁跨越远距离城市。
4. 跨城日减少景点密度。
5. 如果天数不足以舒适覆盖全部目的地，在warning中明确建议减少城市数量。
6. 不伪造具体班次、实时票价、营业时间、酒店库存或天气。
7. 交通信息标注出发前核验。
8. dayOutlines长度必须严格等于用户输入天数。
9. 所有金额必须是number。

JSON结构必须严格为：
{
  "tripTitle": "string",
  "destination": "string",
  "cities": [
    {
      "name": "string",
      "days": 0,
      "reason": "string"
    }
  ],
  "route": ["string"],
  "overview": "string",
  "budgetPlan": {
    "accommodation": 0,
    "food": 0,
    "transport": 0,
    "activities": 0,
    "other": 0,
    "total": 0
  },
  "dayOutlines": [
    {
      "day": 1,
      "date": "YYYY-MM-DD",
      "city": "string",
      "theme": "string",
      "mainAreas": ["string"],
      "targetBudget": 0
    }
  ],
  "warning": "string",
  "verificationNotice": "部分营业时间、价格和交通信息可能变化，请在出发前通过官方渠道核验。"
}`
}

export function buildOutlinePrompt(request: GenerateItineraryRequest) {
  const budgetContext = request.budgetContext
    ? `预算规划参考：住宿${request.budgetContext.hotel}元，餐饮${request.budgetContext.food}元，往返交通${request.budgetContext.flight}元，当地交通${request.budgetContext.localTransport}元，活动${request.budgetContext.activities}元，签证保险${request.budgetContext.visaInsurance}元，购物备用${request.budgetContext.shoppingReserve}元。`
    : '预算规划参考：用户未导入预算明细。'

  return `请生成行程骨架JSON。

用户输入：
- 目的地：${request.destination}
- 出发日期：${request.startDate || '未指定'}
- 旅行天数：${request.days}
- 出行人数：${request.travelers}
- 总预算：${request.budget}元
- 旅行节奏：${paceCopy[request.pace]}
- 旅行偏好：${request.preferences.join('、') || '未选择'}
- 补充要求：${request.additionalRequirements || '无'}
- ${budgetContext}

请只返回骨架JSON：
- dayOutlines长度必须等于${request.days}
- day必须从1连续递增
- 不要生成每日详细描述
- 不要增加额外顶层字段`
}

export function buildDaysSystemPrompt() {
  return `你是一名专业旅行规划师。你必须输出合法JSON，不能输出Markdown代码块，不能输出JSON以外的解释文字。

你现在只生成指定批次的每日详情，每批最多3天。

内容要求：
1. 必须结合对应城市、主题和区域。
2. 每日内容不能机械重复。
3. 每日上午、下午、晚上 title最多20个中文字符。
4. description最多80个中文字符。
5. transport最多35个中文字符。
6. 午餐、晚餐建议最多40个中文字符。
7. 摄影建议最多80个中文字符。
8. tips最多3条，每条最多40个中文字符。
9. verificationRequired最多2条，每条最多40个中文字符。
10. 不伪造实时班次、票价、营业时间、天气或酒店库存。
11. 输出days数组长度必须等于本批输入天数。

JSON结构必须严格为：
{
  "days": [
    {
      "day": 1,
      "date": "YYYY-MM-DD",
      "city": "string",
      "theme": "string",
      "morning": {
        "title": "string",
        "description": "string",
        "transport": "string"
      },
      "afternoon": {
        "title": "string",
        "description": "string",
        "transport": "string"
      },
      "evening": {
        "title": "string",
        "description": "string",
        "transport": "string"
      },
      "meals": {
        "lunch": "string",
        "dinner": "string"
      },
      "estimatedBudget": {
        "accommodation": 0,
        "food": 0,
        "transport": 0,
        "activities": 0,
        "other": 0,
        "total": 0
      },
      "photography": {
        "recommendedTime": "string",
        "recommendedLocation": "string",
        "suggestion": "string"
      },
      "tips": ["string"],
      "verificationRequired": ["string"]
    }
  ]
}`
}

export function buildDaysPrompt(request: GenerateItineraryDaysRequest) {
  return `请生成以下批次的每日详情JSON。

行程概要：
- 标题：${request.tripContext.tripTitle}
- 目的地：${request.tripContext.destination}
- 路线：${request.tripContext.route.join(' → ')}
- 概述：${request.tripContext.overview}

用户输入：
- 天数：${request.userInput.days}
- 人数：${request.userInput.travelers}
- 预算：${request.userInput.budget}元
- 节奏：${paceCopy[request.userInput.pace]}
- 偏好：${request.userInput.preferences.join('、') || '未选择'}
- 补充要求：${request.userInput.additionalRequirements || '无'}

本批天数：
${request.days
  .map(
    (day) =>
      `- Day ${day.day} ${day.date} ${day.city}：${day.theme}，区域：${day.mainAreas.join('、')}，目标预算${day.targetBudget}元`,
  )
  .join('\n')}

请只返回本批days JSON，不要增加额外顶层字段。`
}

export function buildOutlineRepairPrompt(rawContent: string, request: GenerateItineraryRequest) {
  return `上一次行程骨架无法解析。请只返回修复后的合法JSON，不要解释。

要求：
- 顶层字段只能包含 tripTitle、destination、cities、route、overview、budgetPlan、dayOutlines、warning、verificationNotice
- dayOutlines长度必须等于${request.days}
- 金额必须是number

原始内容：
${rawContent.slice(0, 9000)}`
}

export function buildDaysRepairPrompt(rawContent: string, request: GenerateItineraryDaysRequest) {
  return `上一次每日详情无法解析。请只返回修复后的合法JSON，不要解释。

要求：
- 顶层字段只能包含 days
- days长度必须等于${request.days.length}
- day编号必须为：${request.days.map((day) => day.day).join('、')}
- 金额必须是number

原始内容：
${rawContent.slice(0, 9000)}`
}
