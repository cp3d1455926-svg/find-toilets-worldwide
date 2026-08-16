# 部署指南 (Deployment Guide)

## 1. 架构总览

```
┌──────────────┐      /api/v1/* 代理       ┌──────────────┐      ┌──────────────────┐
│    Vercel    │ ────────────────────────▶ │    Render    │ ───▶ │ MongoDB Atlas M0 │
│ Next.js 前端 │  vercel.json routes 或    │ Express 后端 │      │    (免费层)      │
│              │  next.config.mjs rewrites │              │      └──────────────────┘
└──────────────┘                           └──────────────┘
        ▲                                        ▲
        │ push main / PR                        │ push main
        └────────────── GitHub Actions ─────────┘
                        (ci / deploy / backup)
```

- **前端** Next.js 14 → Vercel（免费 Hobby 计划）
- **后端** Node.js + Express（TypeScript）→ Render（免费计划，冷启动较慢）
- **数据库** MongoDB Atlas 免费层（M0，250MB 存储，无自动备份）
- **CI/CD** GitHub Actions（本仓库 `.github/workflows/`）

## 2. 文件清单

| 文件 | 用途 |
|---|---|
| `docker-compose.yml` | 本地一键启动 MongoDB + 后端 + 前端 |
| `vercel.json` | Vercel monorepo 构建（`frontend/`）+ `/api/*` 平台代理到 Render |
| `render.yaml` | Render Blueprint（后端服务、环境变量、健康检查） |
| `.env.example` / `backend/.env.example` | 后端环境变量模板（后者与 `src/config/env.ts` 的 zod schema 一致，为权威模板） |
| `frontend/.env.local.example` | 前端环境变量模板（含 rewrite 代理、地图、mock 开关） |
| `.github/workflows/ci.yml` | 配置校验 → 静态检查（typecheck / lint）→ 生产构建 |
| `.github/workflows/deploy.yml` | 推送到 main 时部署 Vercel + Render |
| `.github/workflows/backup.yml` | 每周 mongodump 备份（可选） |
| `package.json` | npm workspaces 根配置（dev / build / typecheck / lint 一键脚本） |

## 3. 前置条件

前后端代码已就绪（本仓库已包含 `backend/` 与 `frontend/`）。npm scripts 现状：

| 目录 | scripts |
|---|---|
| `backend/` | `dev` / `build`（tsc）/ `start` / `typecheck`（无 `test` / `lint`） |
| `frontend/` | `dev` / `build` / `start` / `lint`（next lint）/ `typecheck`（无 `test`） |

健康检查端点已实现：`GET /api/v1/health`（`backend/src/routes/index.ts`，挂载于 `/api/v1` 前缀下），与 `render.yaml` 的 `healthCheckPath` 一致。
注意：当前实现**无论数据库是否连接都返回 200**（仅上报状态）。如需让 Render 在 DB 掉线时标记 Unhealthy，可改为：

```ts
// backend/src/routes/index.ts
router.get('/health', (_req, res) => {
  const dbState = mongoose.connection.readyState;
  if (dbState !== 1) {
    res.status(503).json({ success: false, data: { status: 'degraded', db: `disconnected (state ${dbState})` } });
    return;
  }
  res.json({ success: true, data: { status: 'ok', uptime: process.uptime(), timestamp: new Date().toISOString(), db: 'connected' } });
});
```

## 4. 本地开发

```bash
# 方式 A：全部容器化（需为 frontend/ 与 backend/ 各准备 Dockerfile）
docker compose up --build
# 前端 http://localhost:3000 | 后端 http://localhost:5000/api/v1/health

# 方式 B：仅容器化数据库，前后端用 Node 跑（推荐日常开发）
docker compose up -d mongodb
cd backend  && cp .env.example .env && npm install && npm run dev   # :5000
cd frontend && cp .env.local.example .env.local && npm install && npm run dev  # :3000

# 方式 C：workspace 一键（根目录，需先 npm install）
npm run dev
```

前端 `next.config.mjs` 会把 `/api/v1/*` rewrite 到 `BACKEND_API_URL`（默认 `http://localhost:5000`），浏览器始终访问同源地址，无 CORS 问题。

### Dockerfile 参考（compose 的 `build: ./backend` / `build: ./frontend` 依赖它们）

`backend/Dockerfile`：
```dockerfile
FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY . .
RUN npm run build
EXPOSE 5000
CMD ["npm", "start"]
```

`frontend/Dockerfile`（NEXT_PUBLIC 变量必须在构建时注入）：
```dockerfile
FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
ARG NEXT_PUBLIC_API_URL=http://localhost:5000/api/v1
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL
RUN npm run build

FROM node:20-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/package.json ./package.json
COPY --from=builder /app/public ./public
EXPOSE 3000
CMD ["npx", "next", "start"]
```

## 5. 环境变量一览（与代码 schema 保持一致）

| 变量 | 示例值 | 位置 | 说明 |
|---|---|---|---|
| `MONGODB_URI` | `mongodb+srv://user:pass@cluster.mongodb.net/find-toilets` | 后端 | Render Dashboard 手动配置 |
| `PORT` | `5000` | 后端 | 代码默认 4000；本地 compose 覆盖为 5000（与前端 `BACKEND_API_URL` 默认一致）。**Render 自动注入，勿手动设置** |
| `NODE_ENV` | `production` | 后端 | Render blueprint 已设 |
| `CORS_ORIGINS` | `https://find-toilets.vercel.app` | 后端 | 逗号分隔多个；**留空 = 允许所有来源**（生产必须填写） |
| `OVERPASS_API_URL` | `https://overpass-api.de/api/interpreter` | 后端 | Overpass 数据源 |
| `SYNC_CRON_SCHEDULE` | `0 3 * * *` | 后端 | 定时同步（默认关闭；Render 免费层休眠时不生效） |
| `BACKEND_API_URL` | `http://localhost:5000` | 前端 | `next.config.mjs` rewrite 代理目标；Vercel 生产设为 Render 地址 |
| `NEXT_PUBLIC_API_URL` | `/api/v1` | 前端 | **构建时内联**；默认同源 `/api/v1`，生产走代理即可留默认 |
| `NEXT_PUBLIC_MAP_TILE_URL` | 空 | 前端 | 覆盖默认 CARTO 瓦片（可选） |
| `NEXT_PUBLIC_ENABLE_MOCK` / `NEXT_PUBLIC_MOCK_ON_ERROR` | `false` / `true` | 前端 | 演示模式开关（生产建议全关） |

完整后端变量（限流、同步区域、日志级别等）见 `backend/.env.example`。

## 6. MongoDB Atlas 配置

1. 创建免费集群（M0，区域建议与 Render 同区，如 `singapore` / `oregon`）
2. Database Access → 创建数据库用户（读写权限）
3. Network Access：
   - 本地开发：允许你当前公网 IP（临时）
   - CI 备份（backup.yml）：允许 GitHub Runner IP（或仅手动触发备份）
   - Render：免费层出口 IP 不固定，可临时允许 `0.0.0.0/0`（了解风险），或升级后使用固定出口 IP
4. 复制连接串填入 Render Dashboard 的 `MONGODB_URI`

## 7. 部署后端 → Render

- 方式 A（推荐）：Render Dashboard → New + → Blueprint → 选择本仓库，自动读取 `render.yaml`
- 方式 B：手动创建 Web Service，Root Directory 选 `backend`，其余参数参照 `render.yaml`

部署完成后务必在 Dashboard 补填两个 `sync: false` 变量：`MONGODB_URI`、`CORS_ORIGINS`。
验证：访问 `https://find-toilets-backend.onrender.com/api/v1/health` 应返回 `200`。

## 8. 部署前端 → Vercel

1. Vercel → Add New Project → Import 本 GitHub 仓库
2. 仓库根目录的 `vercel.json` 已配置 `builds` 指向 `frontend/`（`@vercel/next`），无需再选 Root Directory
3. **修改 `vercel.json` 中 `routes[0].dest` 为你的真实 Render 地址**（当前为占位符）：
   ```json
   { "src": "/api/(.*)", "dest": "https://your-app.onrender.com/api/$1" }
   ```
4. 配置自定义域名，Vercel 自动签发 HTTPS 证书

**生产 API 代理二选一**：
- **方式 A（当前 vercel.json）**：平台层 routes 把 `/api/*` 代理到 Render。next.config 的 rewrite 会被平台路由先命中，二者不冲突。
- **方式 B**：在 Vercel 项目 Environment Variables 设置 `BACKEND_API_URL=https://find-toilets-backend.onrender.com`，由 `next.config.mjs` rewrites 代理（可删除 vercel.json 的 routes 段，保留 builds 段）。设置于 Dashboard 或 deploy.yml 的 `BACKEND_API_URL` secret。

## 9. GitHub Actions

在仓库 Settings → Secrets and variables → Actions 添加：

| Secret | 用途 | 获取方式 |
|---|---|---|
| `VERCEL_TOKEN` | Vercel CLI 鉴权 | Vercel → Settings → Tokens |
| `VERCEL_ORG_ID` | 组织/个人 ID | `vercel pull` 后查看 `.vercel/project.json` |
| `VERCEL_PROJECT_ID` | 项目 ID | 同上 |
| `NEXT_PUBLIC_API_URL` | （可选）构建期覆盖 | 需与 Vercel 项目环境变量一致 |
| `BACKEND_API_URL` | （可选）方式 B 代理目标 | 指向 Render 服务地址 |
| `RENDER_DEPLOY_HOOK_URL` | 触发 Render 部署 | Render → Service → Deploy Hook |
| `MONGODB_URI` | 备份用 Atlas 连接串 | Atlas Dashboard |

- `ci.yml`：push/PR 自动运行；先做配置文件语法校验（JSON/YAML/actionlint），再做 typecheck + lint，最后生产构建
- `deploy.yml`：仅推送到 `main` 触发；缺少对应 secret 时该 job 自动跳过（`if` 判断）
- 若 Render 已开启 Git 自动部署（`autoDeploy: true`），`deploy.yml` 的后端 job 会重复触发，**二选一**（render.yaml 设 `autoDeploy: false` 或删除后端 job）

## 10. 安全注意事项

1. **HTTPS**：Vercel / Render 免费层均自动提供
2. **密钥不入库**：敏感值走 Render Dashboard / GitHub Secrets；`.env*` 已被 `.gitignore` 排除（示例文件除外）
3. **CORS**：生产 `CORS_ORIGINS` 只填 Vercel 域名；通过代理访问时同源不受 CORS 限制，但直连 Render 时白名单生效
4. **Atlas Network Access**：最小权限原则；CI 备份建议用只读数据库用户
5. **API 防护**：后端已有 `helmet` + `express-rate-limit`（含 `/sync` 独立限流）+ `trust proxy`，勿在部署层禁用
6. **依赖安全**：建议 CI 追加 `npm audit --audit-level=high`，或启用 Dependabot

## 11. 数据库备份策略

- **免费层（M0）**：无自动备份 → 每周 `backup.yml` 用 `mongodump` 导出为 artifact（保留 30 天）
- **付费层**：开启 Atlas Cloud Backup（PITR 或定时快照），推荐作为长期方案
- 恢复：`mongorestore --uri <MONGODB_URI> --archive=<备份文件> --gzip`
- 进阶：把备份上传到 S3/OSS 并配置生命周期，避免依赖 Actions artifact

## 12. 常见问题

| 现象 | 原因与解决 |
|---|---|
| 前端连不上 `/api/*` | `vercel.json` 的 `dest` 还是占位符 URL，改成真实 Render 域名；或改用方式 B 设置 `BACKEND_API_URL` |
| 改了 `NEXT_PUBLIC_API_URL` 不生效 | 该变量构建时内联，必须重新构建部署（本地需重启 dev server） |
| Render 启动失败 / 无法访问 | 代码硬编码端口；后端应使用 `process.env.PORT`（Render 自动注入），本地 fallback 5000 |
| Render 健康检查一直 Unhealthy | 确认 `GET /api/v1/health` 可访问；若 DB 断开仍返回 200，可按第 3 节改为 503 |
| MongoDB 连不上 | Atlas Network Access 未放行来源 IP；或连接串用户密码错误 |
| `docker compose up` 提示找不到 Dockerfile | 按第 4 节补建 `backend/Dockerfile` 与 `frontend/Dockerfile` |
| CI 的 frontend build 被跳过 | Next.js 需要 `app/` 或 `pages/` 目录；页面脚手架完成后自动恢复 |
| CORS 报错 | 确认后端 `CORS_ORIGINS` 包含请求来源（逗号分隔可配多个） |
