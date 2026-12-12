# 企业协商与运营看板平台（enterprise-platform）

面向涉旅经营企业（酒店、OTA、旅行社、景区、餐饮交通）的客诉直连协商工作台与运营数据看板，并作为核心共享数据库的唯一 Flyway Schema Owner。

```text
enterprise-platform/
├── frontend/     # 企业工作台 & 运营统计看板（Vite + React 19 + ECharts + TS，端口 :5175）
├── backend/      # 企业端 Java 服务 & Schema Owner（Spring Boot 3.4 + Flyway + OpenPDF，端口 :8083）
├── docs/         # 企业端接口与后端实现基线文档
└── scripts/      # 平台辅助脚本
```

## 本地启动

```powershell
# 启动后端（http://localhost:8083，自动初始化共享 H2 数据库与 12 条演示工单）
cd backend
.\mvnw.cmd spring-boot:run

# 启动前端（http://localhost:5175）
cd frontend
npm.cmd install
npm.cmd run dev
```
