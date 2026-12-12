# 海州市旅游直连协商平台 · 企业协商工作台与运营看板（`enterprise-web`）

独立运行的**游客—企业直连反馈与自主协商平台企业端**（端口 `5175`，对应 Java 后端 `:8083`），采用 Monochrome Swiss Editorial 极简黑白画廊规范设计，面向涉旅企业处理专员与运营视角提供涉诉反馈收件箱、AI 协商参考、多轮退赔和解方案、PDF 协议生成及数据运营看板。

## 技术栈
- Vite 6 + React 19 + TypeScript 5.6（Strict）
- Tailwind CSS v4 + ECharts 5 + Lucide React + Motion + Sonner
- React Router v7 + Zustand v5

## 核心路由
- `/`、`/cases`：企业反馈协商收件箱（四态筛选：待处理 / 协商中 / 已和解 / 未达成、全局搜索、入驻商户视角切换、一键重置演示数据）
- `/respond/:token`：免登录 / 工作台直达本案协商处理页（AI 协商参考与人类确认采纳/修改/忽略、多轮和解方案提出与修订、拒绝/终止协商、协商和解协议 PDF 生成与打印）
- `/dashboard`：企业运营数据看板（KPI 汇总、24h 首次响应 / 7 日协商 SLA 跟踪、ECharts 趋势与品类分析、CSV/JSON 报告导出）

## 本地开发与构建
```bash
npm install
npm run dev        # 启动在 http://localhost:5175（自动代理 /api/v1/enterprise 至 :8083）
npm run typecheck  # TypeScript 严格类型检查
npm run build      # 生产构建
```

> 说明：本应用为毕业设计/竞赛演示环境，前端采用 API 优先 + 本地模拟自动降级并持久化至浏览器 `localStorage`，断网可正常演示。
