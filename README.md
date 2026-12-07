# 海州市旅游投诉受理与处理平台

面向文旅主管部门的旅游投诉协同处理平台（毕业设计 / 竞赛项目，单城市试点，全模拟数据）。

## 目录结构（三个完全隔离的独立全栈平台工作空间）

```text
tourist-complaint-platform/
├── tourist-platform/               # 独立平台 1：游客服务平台
│   ├── frontend/                   # 游客端 H5（端口 :5173）
│   ├── backend/                    # 游客端后端服务（预留）
│   ├── docs/                       # 平台专属文档
│   ├── scripts/                    # 平台专属脚本
│   └── README.md
├── admin-platform/                 # 独立平台 2：文旅管理平台
│   ├── frontend/                   # 文旅管理端 Web（端口 :5174）
│   ├── backend/                    # 管理端后端服务（预留）
│   ├── docs/                       # 平台专属文档
│   ├── scripts/                    # 平台专属脚本
│   └── README.md
├── enterprise-platform/            # 独立平台 3：企业协查应答平台
│   ├── frontend/                   # 企业应答端 Web（端口 :5175）
│   ├── backend/                    # 企业端后端服务（预留）
│   ├── docs/                       # 平台专属文档
│   ├── scripts/                    # 平台专属脚本
│   └── README.md
├── docs/                           # 项目总需求说明书与前端设计规范
├── .gitignore
└── README.md
```

三个平台相互完全隔离，各自独立管理前后端代码、依赖、文档与构建部署，便于分模块审查与后续演进。

## 本地快速启动

```powershell
# 1. 游客服务平台（http://localhost:5173）
cd tourist-platform/frontend; npm.cmd run dev

# 2. 文旅管理平台（http://localhost:5174）
cd admin-platform/frontend; npm.cmd run dev

# 3. 企业协查应答平台（http://localhost:5175）
cd enterprise-platform/frontend; npm.cmd run dev
```

## 核心文档

- 需求基线：[docs/旅游投诉受理与处理平台需求说明书.md](docs/旅游投诉受理与处理平台需求说明书.md)
- 前端规范：[docs/前端设计规范.md](docs/前端设计规范.md)
