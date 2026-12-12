# 游客服务平台（tourist-platform）

面向涉旅消费者的一线投诉与直连协商 H5 平台，包含独立极简黑白画廊风格前端与 Spring Boot 3.4 Java Web 后端。

```text
tourist-platform/
├── frontend/     # 游客端移动 H5（Vite + React 19 + TS，端口 :5173）
├── backend/      # 游客端独立 Java 服务（Spring Boot 3.4 + MyBatis-Plus，端口 :8081）
├── docs/         # 游客端接口与后端实现基线文档
└── scripts/      # 平台辅助脚本
```

## 本地启动

```powershell
# 启动前端（http://localhost:5173）
cd frontend
npm.cmd install
npm.cmd run dev

# 启动后端（http://localhost:8081，需先确保 enterprise-platform/backend :8083 已完成建表）
cd backend
.\mvnw.cmd spring-boot:run
```
