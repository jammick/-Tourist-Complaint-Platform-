# 海州市旅游投诉服务 · 游客端（tourist-h5）

面向游客的移动端 H5 投诉受理与进度查询应用，独立运行于端口 `5173`，采用离线模拟数据与本地持久化草稿，无外部 CDN 依赖。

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
- `/`：服务首页（我要投诉、查询办理进度、3 个典型场景一键体验、维权须知）
- `/complaint/new`：三步投诉填报（描述经过与模拟语音 -> 系统辅助识别核对与举证 -> 确认提交，支持草稿自动保存）
- `/complaint/success/:id`：提交回执页（编号复制、2 个工作日受理时限提示、跳转详情）
- `/query`：进度查询页（编号/关键词检索、手机号与模拟验证码查询、5 类案件状态筛选）
- `/case/:id`：案件详情页（通俗管辖说明、办理时间线、调解书手写模拟签字、结案三项满意度评价与复核申请）
