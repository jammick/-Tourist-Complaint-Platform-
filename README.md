# 海州市涉旅消费直连反馈与协商平台（旅游投诉受理与处理平台）

面向「游客 — 企业」单层直连商业客诉反馈与自主协商平台（毕业设计 / 竞赛项目，单城市试点，全模拟数据，支持前后端联调与纯前端离线演示）。

## 目录结构（两个完全隔离的独立全栈平台工作空间）

```text
tourist-complaint-platform/
├── tourist-platform/               # 独立平台 1：游客端 H5 与后端服务
│   ├── frontend/                   # 游客端移动 H5（Vite + React 19，端口 :5173）
│   ├── backend/                    # 游客端 Java Web 服务（Spring Boot 3.4，端口 :8081）
│   ├── docs/                       # 游客端平台接口与实现基线文档
│   ├── scripts/                    # 平台专属脚本
│   └── README.md
├── enterprise-platform/            # 独立平台 2：企业协商工作台、看板与核心后端
│   ├── frontend/                   # 企业工作台 & 运营统计看板（Vite + React 19，端口 :5175）
│   ├── backend/                    # 企业端 Java Web 服务 & 唯一 Flyway Schema Owner（端口 :8083）
│   ├── docs/                       # 企业端平台接口与实现基线文档
│   ├── scripts/                    # 平台专属脚本
│   └── README.md
├── docs/                           # 项目总需求说明书（V2.0 双端直连基线）
├── .gitignore
└── README.md
```

两个平台相互隔离、各自独立构建部署，共享同一核心数据库（`demo` 模式下由 `:8083` 的 Flyway 自动建表并托管 `H2 AUTO_SERVER=TRUE`）。

## 核心业务闭环（四态单层模型）

```text
游客提交反馈 (待处理 / 24h响应)
   ├── 企业提出退赔方案 ──▶ 协商中 (可多轮修订) ──┬── 游客签字同意 ──▶ 已和解 (+和解协议PDF + 评价)
   │                                              └── 游客拒绝 / 企业终止 ──▶ 未达成 (+评价)
   └── 企业明确拒绝退赔 ───────────────────────────▶ 未达成 (+评价)
```

## 本地快速启动

### 1. 启动后端双服务（需 JDK 21+，先启动企业端 `:8083` 以初始化共享 H2 库）
```powershell
# 1. 企业端后端（Schema Owner，http://localhost:8083）
cd enterprise-platform/backend; .\mvnw.cmd spring-boot:run

# 2. 游客端后端（待 :8083 /actuator/health UP 后启动，http://localhost:8081）
cd tourist-platform/backend; .\mvnw.cmd spring-boot:run
```

### 2. 启动前端双工作空间（API 优先，后端未启时自动降级本地 Mock 演示）
```powershell
# 1. 游客服务 H5（http://localhost:5173）
cd tourist-platform/frontend; npm.cmd run dev

# 2. 企业协商与看板工作台（http://localhost:5175）
cd enterprise-platform/frontend; npm.cmd run dev
```

## 核心文档

- 需求基线（V2.0）：[docs/旅游投诉受理与处理平台需求说明书.md](docs/旅游投诉受理与处理平台需求说明书.md)
- 游客端后端基线：[tourist-platform/docs/游客端后端技术栈与实现基线.md](tourist-platform/docs/游客端后端技术栈与实现基线.md)
- 企业端后端基线：[enterprise-platform/docs/企业端后端技术栈与实现基线.md](enterprise-platform/docs/企业端后端技术栈与实现基线.md)
