# 海州市旅游直连协商平台 · 游客端（tourist-h5）

面向游客的移动端 H5 消费反馈与在线直连协商应用，独立运行于端口 `5173`，采用 API 优先 + 本地模拟数据自动降级（支持 `:8081` 后端联调与断网演示），无外部 CDN 依赖。

## 技术栈
- Vite 6 + React 19 + TypeScript 5.6 + Tailwind CSS v4
- React Router v7 + Zustand v5 + Lucide React + Sonner + Motion

## 本地运行

```bash
npm install
npm run dev       # http://localhost:5173
npm run typecheck # TypeScript 严格校验
npm run build     # 生产构建
```

## 页面路由
- `/`：服务首页（我要反馈投诉、查询办理进度、3 个典型场景一键体验、24h/7d 直连协商须知）
- `/complaint/new`：三步填报向导（描述经过与模拟语音 -> 智能要素识别核对与举证 -> 确认直达涉事企业，支持草稿自动保存）
- `/complaint/success/:id`：提交回执页（编号复制、企业 24 小时首次响应提示、直连协商商家信息、跳转详情）
- `/query`：进度查询页（编号/关键词检索、手机号与模拟验证码查询、4 类状态筛选：待处理 / 协商中 / 已和解 / 未达成）
- `/case/:id`：案件详情页（涉事企业直连协商信息、协商时间线、企业方案手写签字确认与拒绝结束协商、已和解/未达成三项满意度评价）
