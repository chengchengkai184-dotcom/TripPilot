# TripPilot

你的智能旅行规划助手。

TripPilot 当前版本是 V3.1，包含预算规划和 DeepSeek AI 行程规划。预算模块负责估算旅行支出，AI 行程模块通过本地 Node 后端安全调用 DeepSeek，并采用“路线骨架 + 每日详情批次”的分阶段生成流程。

## 当前版本

TripPilot V3.1

## 技术架构

```text
React 前端
  -> Vite dev proxy
  -> 本地 Node / Express API
  -> DeepSeek Chat Completions API

AI行程生成：
  1. /api/generate-itinerary-outline 生成路线骨架
  2. /api/generate-itinerary-days 每批最多生成3天详情
  3. 前端用TypeScript校正预算汇总
```

API Key 只由本地 Node 后端读取，不会写入 React 源码、浏览器请求参数、localStorage 或构建产物。

## 当前功能

- 预算规划：
  - 旅行天数和总预算上限输入
  - 穷游、标准、舒适、豪华四种动态预算方案
  - 七项费用明细：住宿、餐饮、往返交通、当地交通、门票活动、签证保险、购物备用
  - 预计总预算、每日预算、预算上限进度和支出占比
  - 本地预算评价和建议
  - localStorage 自动保存、刷新恢复和重置预算
  - 空值、负数和边界数据保护
- AI 行程规划：
  - 输入目的地、出发日期、天数、人数、预算、旅行节奏、旅行偏好和补充要求
  - 从预算规划导入旅行天数、总预算和七项预算上下文
  - 先生成路线骨架，再按最多3天一批生成每日详情
  - 支持多城市路线顺序和停留天数分配
  - 支持生成进度、已完成天数、等待时间、取消生成和继续生成
  - 支持单批失败后只重新生成该批次
  - 使用严格 JSON 结构展示旅行标题、路线、预算评价和每日安排
  - 每日卡片默认折叠，展开后展示时间轴、餐饮、交通、预算、摄影建议、注意事项和需要核验的信息
  - 前端统一校正 AI 每日预算和分类预算汇总
  - 相同输入会提示历史缓存，可选择查看缓存或重新调用 AI
  - 支持单日展开/收起、展开全部、收起全部、重新编辑、重新生成和返回预算规划
  - AI 表单和最近一次成功生成结果使用独立 localStorage 保存
  - 历史 Preview 模拟数据可继续展示，但会标记为“历史演示数据”

## 技术栈

- React
- TypeScript
- Vite
- Node.js
- Express
- OpenAI 兼容 SDK
- DeepSeek Chat Completions
- CSS
- localStorage

## DeepSeek 配置

复制环境变量示例：

```bash
cp .env.example .env
```

在 `.env` 中填写：

```bash
DEEPSEEK_API_KEY=your_deepseek_api_key
DEEPSEEK_BASE_URL=https://api.deepseek.com
DEEPSEEK_MODEL=deepseek-v4-flash
API_PORT=3001
```

安全说明：

- `.env` 已加入 `.gitignore`。
- 不要使用 `VITE_DEEPSEEK_API_KEY`。
- 不要把真实 API Key 写入 README、源码、截图或提交记录。
- 服务端不会在日志中打印 API Key。

## 本地运行方式

安装依赖：

```bash
npm install
```

配置环境变量：

```bash
cp .env.example .env
```

填写 `.env` 中的 `DEEPSEEK_API_KEY` 后启动：

```bash
npm run dev
```

`npm run dev` 会同时启动：

- 前端：Vite
- 后端：Node / Express API

也可以单独启动：

```bash
npm run dev:client
npm run dev:server
```

构建生产版本：

```bash
npm run build
```

运行代码检查：

```bash
npm run lint
```

## 项目结构

```text
server/
  index.ts       Node API入口
  deepseek.ts    DeepSeek调用、分阶段JSON重试和错误分类
  prompt.ts      骨架与每日详情提示词
  validation.ts  请求校验和模型输出校验

src/
  components/            预算规划组件
  components/itinerary/  AI行程组件
  services/              前端API请求
  types/                 TypeScript类型
  utils/                 预算计算、行程存储、预算校正和格式化逻辑
  App.tsx                模块切换、状态管理和页面组合
  App.css                页面样式
  index.css              全局样式
```

## 后续规划

- 优化 AI 行程的可编辑能力。
- 增加行程结果导出。
- 增加多币种预算展示。
- 探索摄影助手模块。
- 后续再评估地图、天气、酒店、机票、登录等能力。
