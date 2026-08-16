# 全球找厕所 — 后端 API

面向"全球找厕所"应用的 Express + TypeScript 后端服务：

- 从 **OpenStreetMap Overpass API** 抓取全球公共厕所数据（node + way）
- 转换并去重存储到 **MongoDB**（基于 `osmId` 唯一键 upsert，2dsphere 地理索引）
- 提供 **RESTful API**：附近厕所查询、详情、按区域触发同步

## 技术栈

| 组件 | 技术 |
| --- | --- |
| 运行时 | Node.js 18+（ESM） |
| Web 框架 | Express 4 + TypeScript |
| 数据库 | MongoDB + Mongoose 8 |
| HTTP 客户端 | Axios（Overpass API） |
| 校验 | Zod（请求参数校验） |
| 限流 | express-rate-limit |
| 日志 | Winston + Morgan |
| 定时任务 | node-cron（可选） |

## 目录结构

```
backend/
├── .env.example          # 环境变量示例
├── package.json
├── tsconfig.json
├── README.md
└── src/
    ├── server.ts         # 启动入口 (连库 → 定时任务 → HTTP → 优雅停机)
    ├── app.ts            # Express 应用组装
    ├── config/
    │   ├── env.ts        # 环境变量解析与校验 (zod)
    │   └── db.ts         # MongoDB 连接
    ├── models/
    │   └── Toilet.ts     # Mongoose 模型 (2dsphere 索引, osmId 唯一)
    ├── services/
    │   ├── overpass.ts   # Overpass 查询构建 + 抓取 + 重试
    │   ├── toiletService.ts # 标签→数据模型转换、upsert 去重、附近查询
    │   └── syncService.ts   # 同步编排 (锁 + 统计)
    ├── controllers/
    │   ├── toiletController.ts
    │   └── syncController.ts
    ├── routes/           # /toilets /sync /health
    ├── middlewares/      # 校验 / 限流 / 错误处理
    ├── jobs/
    │   └── syncJob.ts    # 定时同步 (可选)
    ├── scripts/
    │   └── syncOnce.ts   # 一次性同步 CLI
    ├── types/            # Overpass / Geo / Express 类型
    └── utils/            # logger / errors / bbox / asyncHandler
```

## 快速开始

### 1. 环境要求

- Node.js ≥ 18
- MongoDB（本地 `mongod` 或远程实例，如 MongoDB Atlas）

### 2. 安装与配置

```bash
cd backend
npm install
cp .env.example .env      # 按需修改, 至少确认 MONGODB_URI
```

### 3. 启动

```bash
npm run dev               # 开发模式 (tsx watch, 改动自动重启)
npm run build && npm start  # 生产模式 (编译后运行 dist/)
```

启动后访问 `http://localhost:4000/api/v1/health` 验证服务与数据库连接。

### 4. 同步第一批数据

```bash
# 同步默认区域 (柏林, 由 SYNC_DEFAULT_BBOX 控制)
curl -X POST http://localhost:4000/api/v1/sync

# 或指定范围: [south, west, north, east]
curl -X POST http://localhost:4000/api/v1/sync \
  -H "Content-Type: application/json" \
  -d '{"bbox": [52.50, 13.33, 52.56, 13.46]}'

# 或指定圆心 + 半径 (米)
curl -X POST http://localhost:4000/api/v1/sync \
  -H "Content-Type: application/json" \
  -d '{"center": {"lng": 13.4050, "lat": 52.5200}, "radius": 5000}'
```

也可以用脚本方式（不进 HTTP）：

```bash
npm run sync:now
SYNC_BBOX="52.50,13.33,52.56,13.46" npm run sync:now
```

## API 文档

统一响应格式：

```json
// 成功
{ "success": true, "data": ..., "meta": { ... } }
// 失败
{ "success": false, "error": { "code": "VALIDATION_ERROR", "message": "...", "details": { ... } } }
```

### `GET /api/v1/health`

服务与数据库健康检查。

### `GET /api/v1/toilets/nearby?lng={经度}&lat={纬度}&radius={半径}&limit={数量}`

查询附近厕所，结果按距离升序。

| 参数 | 类型 | 必填 | 默认 | 说明 |
| --- | --- | --- | --- | --- |
| `lng` | number | ✅ | - | 经度 -180 ~ 180 |
| `lat` | number | ✅ | - | 纬度 -90 ~ 90 |
| `radius` | number | ❌ | 2000 | 半径（米），1 ~ 50000 |
| `limit` | number | ❌ | 50 | 最多返回条数，1 ~ 100 |

```bash
curl "http://localhost:4000/api/v1/toilets/nearby?lng=13.4050&lat=52.5200&radius=2000&limit=10"
```

### `GET /api/v1/toilets/:id`

获取厕所详情。`id` 可以是 Mongo `_id`，也可以是 OpenStreetMap `osmId`（如 `node/12345678`）。

```bash
curl http://localhost:4000/api/v1/toilets/node/12345678
```

### `POST /api/v1/sync`

触发一次数据同步（受 `SYNC_RATE_LIMIT_MAX` 限流，进程内互斥锁防止并发）。请求体三选一：

- 空 body → 同步 `SYNC_DEFAULT_BBOX` 默认区域
- `{"bbox": [south, west, north, east]}` → 同步指定矩形区域
- `{"center": {"lng": ..., "lat": ...}, "radius": ...}` → 同步圆心周边区域

响应示例：

```json
{
  "success": true,
  "data": {
    "bbox": { "south": 52.5, "west": 13.33, "north": 52.56, "east": 13.46 },
    "fetched": 318,
    "created": 180,
    "updated": 120,
    "skipped": 18,
    "durationMs": 4213
  }
}
```

## 环境变量

完整说明见 [.env.example](./.env.example)。关键项：

| 变量 | 默认值 | 说明 |
| --- | --- | --- |
| `MONGODB_URI` | `mongodb://127.0.0.1:27017/find-toilets` | MongoDB 连接串 |
| `PORT` | `4000` | 服务端口 |
| `OVERPASS_API_URL` | `https://overpass-api.de/api/interpreter` | Overpass 端点（可换镜像） |
| `OVERPASS_TIMEOUT_MS` | `60000` | Overpass 服务端超时 |
| `OVERPASS_MAX_RETRIES` | `2` | 限流/过载时重试次数 |
| `OVERPASS_USER_AGENT` | `find-toilets-backend/1.0` | **请改成你的标识**（OSM 要求） |
| `SYNC_DEFAULT_BBOX` | 柏林范围 | 默认同步区域 `south,west,north,east` |
| `SYNC_MAX_BBOX_AREA_KM2` | `250000` | 单次同步最大面积保护 |
| `SYNC_LOCK_TTL_MS` | `120000` | 同步锁过期时间（防死锁） |
| `SYNC_CRON_SCHEDULE` | 空 | 定时同步 cron，如 `0 3 * * *`（每天 3 点） |
| `RATE_LIMIT_MAX` | `120` | 通用 API 限流（窗口 60s） |
| `SYNC_RATE_LIMIT_MAX` | `5` | 同步接口限流（窗口 1h） |
| `LOG_LEVEL` | `http` | `error/warn/info/http/debug` |

## 数据模型与 OSM 标签映射

```typescript
interface Toilet {
  osmId: string;              // "node/123" 或 "way/456"
  name: string;
  location: { type: 'Point'; coordinates: [number, number] }; // [经度, 纬度]
  address?: string;           // 由 addr:* 标签拼接
  openingHours?: string;      // opening_hours
  accessibility: boolean;     // access 不是 no/private/employees/delivery
  wheelchairAccessible: boolean; // wheelchair / toilets:wheelchair
  babyFacility: boolean;      // changing_table / baby_feeding / diaper
  free: boolean;              // fee != yes 视为免费
  lastUpdated: Date;
}
```

- **去重**：`osmId` 唯一索引 + `bulkWrite(upsert)`，重复同步只更新不重复插入
- **地理查询**：`location` 上建有 **2dsphere** 索引，附近查询走 `$nearSphere`
- **way 处理**：Overpass 查询使用 `out center`，way 以中心点坐标入库

## 数据同步策略

- **按区域同步**：单次同步限定 bbox 或圆心+半径，避免一次全量查询打爆 Overpass（有面积上限保护）
- **礼貌使用 Overpass**：携带 User-Agent；429/503/504 自动指数退避重试；`/sync` 接口限流
- **进程内锁**：同一时刻只允许一个同步，避免重复抓取；进程崩溃后锁自动过期
- **定时同步（可选）**：设置 `SYNC_CRON_SCHEDULE` 后，服务启动即注册 cron，定时同步默认区域
- **扩展全球覆盖**：如需全量数据，可自行实现瓦片遍历（把世界切分为网格逐个 bbox 调用 `/sync`），本服务已为此做好准备（幂等 upsert）

## 常用命令

```bash
npm run dev          # 开发模式
npm run build        # 编译到 dist/
npm start            # 运行编译产物
npm run typecheck    # 仅类型检查
npm run sync:now     # 一次性同步
```

## License

MIT
