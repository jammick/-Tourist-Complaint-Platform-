# 海州文旅投诉 · 管理端 (`admin-web`)

海州市文旅主管部门旅游投诉受理与处理协同后台（独立前端演示工程，端口 `5174`，全部数据为本地模拟，支持断网演示）。

## 技术栈
- Vite 6 + React 19 + TypeScript 5.6 + Tailwind CSS v4
- React Router v7 + Zustand v5 + ECharts 5.6 + Radix UI + cmdk + Lucide React + Sonner

## 本地运行
```bash
npm install
npm run dev       # http://localhost:5174
npm run typecheck # TypeScript 严格类型校验
npm run build     # 生产构建
```

## 核心功能模块
- **案件中心 (`/cases`)**：4 项聚合指标、Google 下划线状态筛选（URL 同步 `?tab=`）、全局搜索（支持 `Ctrl+K` 快捷检索）、5 态圆点状态与统一时限列、超期行左侧红色警示线。
- **案件详情与协同办理 (`/cases/:id`)**：紧急超期提示横幅、敏感手机号脱敏查看与审计提示、4:3 证据画廊与 Lightbox、企业免登录应答链接复制、带“演示样例 · 不构成法律意见”水印的 A4 调解协议书预览、流转时间轴、系统辅助参考（需人工确认，支持采纳/修改/忽略与法规依据弹窗）及状态驱动的办理操作卡（不可逆操作二次确认并强制填写理由）。
- **数据概览 (`/dashboard`)**：5 项实时聚合指标、海州三区（海州区/云山区/滨湖区）交互地图联动筛选、投诉类型与办结趋势 ECharts 图表及重点督办列表。
- **角色切换与一键重置**：支持在顶栏切换 `受理员 / 承办员 / 督办领导`，并可随时一键重置全部演示数据。
