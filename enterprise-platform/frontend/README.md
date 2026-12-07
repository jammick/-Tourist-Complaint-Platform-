# 海州文旅 · 企业应答工作台 (`enterprise-web`)

独立运行的旅游投诉协同处理平台**企业协查与免登录应答端**（端口 `5175`），采用 Google Workspace Classic 风格设计，面向被投诉涉旅企业提供工单查看、材料核验、正式答辩与和解回执功能。

## 技术栈
- Vite 6 + React 19 + TypeScript 5.6（Strict）
- Tailwind CSS v4 + Lucide React + Motion + Sonner
- React Router v7 + Zustand v5

## 核心路由
- `/`、`/cases`：企业涉诉工单收件箱（左侧分类导航、状态筛选标签、全局搜索、一键重置演示数据）
- `/respond/:token`：免登录本案应答与举证工作台（支持直达链接，如 `/respond/demo-HZ-202612-0001`、`demo-HZ-202612-0002`、`demo-HZ-202612-0003`、`demo-HZ-202612-0008`、`demo-HZ-202612-0009`）

## 本地开发与构建
```bash
npm install
npm run dev        # 启动在 http://localhost:5175
npm run typecheck  # TypeScript 严格类型检查
npm run build      # 生产构建
```

> 说明：本应用为毕业设计/竞赛演示环境，所有案件数据、文件上传及回执均在本地模拟并持久化至浏览器 `localStorage`，断网可正常演示。
