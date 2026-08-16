# 全球找厕所 MVP 实现计划

## 项目概述

**项目名称**: FindToilets - 全球厕所查找应用  
**目标**: 构建一个 Web 应用，帮助用户在中国一线城市快速找到附近的公共厕所  
**技术栈**: Next.js 14 + TypeScript + Tailwind CSS + Mapbox GL JS  
**数据源**: OpenStreetMap Overpass API  

## 技术架构

### 前端
- **框架**: Next.js 14 (App Router)
- **语言**: TypeScript
- **样式**: Tailwind CSS
- **地图**: Mapbox GL JS (或 Leaflet + OpenStreetMap)
- **状态管理**: React Context + Hooks
- **包管理**: pnpm

### 后端/API
- **API 路由**: Next.js API Routes (Serverless)
- **数据缓存**: Vercel KV (Redis) 或内存缓存
- **外部 API**: OpenStreetMap Overpass API

### 部署
- **平台**: Vercel
- **域名**: 自定义域名 (可选)

## 核心功能 (MVP)

### 1. 地图展示
- 全屏地图视图
- 显示附近厕所标记点
- 用户当前位置定位
- 地图缩放和拖拽

### 2. 搜索与筛选
- 基于当前位置搜索
- 按距离排序
- 按设施类型筛选 (无障碍、母婴等)
- 关键词搜索

### 3. 厕所详情
- 地址信息
- 营业时间
- 设施列表 (无障碍、免费/付费等)
- 照片 (如有)
- 用户评分 (如有)

### 4. 导航功能
- 一键跳转到地图应用 (高德/百度/Google Maps)
- 显示距离和预计步行时间

### 5. 响应式设计
- PC 端: 侧边栏 + 地图
- 移动端: 全屏地图 + 底部卡片

## 实现步骤 (Tiny Commits)

### Phase 1: 项目初始化 (Day 1)
1. `feat: initialize Next.js project with TypeScript and Tailwind`
2. `feat: configure ESLint and Prettier`
3. `feat: set up project structure (components, hooks, utils, types)`

### Phase 2: 地图集成 (Day 2-3)
4. `feat: add Mapbox GL JS dependency and basic map component`
5. `feat: implement geolocation hook for user position`
6. `feat: add map controls (zoom, rotate, geolocate)`
7. `feat: style map container for responsive layout`

### Phase 3: Overpass API 集成 (Day 4-5)
8. `feat: create Overpass API client utility`
9. `feat: implement toilet search by bounding box`
10. `feat: add data types for toilet properties`
11. `feat: create API route for fetching toilets`
12. `feat: implement server-side caching with Vercel KV`

### Phase 4: 搜索与筛选 (Day 6-7)
13. `feat: create search input component`
14. `feat: implement filter dropdown for toilet types`
15. `feat: add sort by distance functionality`
16. `feat: create toilet list component`

### Phase 5: 厕所详情 (Day 8-9)
17. `feat: create toilet detail modal/card component`
18. `feat: display toilet properties (hours, facilities, etc.)`
19. `feat: add navigation button to external maps`
20. `feat: implement marker clustering for dense areas`

### Phase 6: 响应式优化 (Day 10-11)
21. `feat: implement mobile-first responsive layout`
22. `feat: add bottom sheet for mobile toilet list`
23. `feat: optimize touch interactions for mobile`
24. `feat: add loading and error states`

### Phase 7: 测试与部署 (Day 12-14)
25. `test: add unit tests for Overpass API client`
26. `test: add integration tests for search functionality`
27. `feat: configure Vercel deployment`
28. `feat: add environment variables for Mapbox token`
29. `docs: update README with setup instructions`

## 文件结构

```
find-toilets-worldwide/
├── src/
│   ├── app/
│   │   ├── layout.tsx
│   │   ├── page.tsx
│   │   └── api/
│   │       └── toilets/
│   │           └── route.ts
│   ├── components/
│   │   ├── map/
│   │   │   ├── MapContainer.tsx
│   │   │   ├── ToiletMarker.tsx
│   │   │   └── MarkerCluster.tsx
│   │   ├── search/
│   │   │   ├── SearchBar.tsx
│   │   │   └── FilterDropdown.tsx
│   │   ├── toilet/
│   │   │   ├── ToiletCard.tsx
│   │   │   ├── ToiletList.tsx
│   │   │   └── ToiletDetail.tsx
│   │   └── ui/
│   │       ├── Button.tsx
│   │       ├── Modal.tsx
│   │       └── Loading.tsx
│   ├── hooks/
│   │   ├── useGeolocation.ts
│   │   ├── useToilets.ts
│   │   └── useMap.ts
│   ├── lib/
│   │   ├── overpass.ts
│   │   ├── cache.ts
│   │   └── maps.ts
│   ├── types/
│   │   └── toilet.ts
│   └── utils/
│       ├── distance.ts
│       └── format.ts
├── public/
│   └── icons/
├── package.json
├── tsconfig.json
├── tailwind.config.ts
├── next.config.js
└── .env.local.example
```

## API 设计

### GET /api/toilets
**Query Parameters:**
- `lat`: 纬度 (必填)
- `lng`: 经度 (必填)
- `radius`: 搜索半径 (米，默认 1000)
- `type`: 厕所类型筛选 (可选)
- `limit`: 返回数量 (默认 50)

**Response:**
```json
{
  "toilets": [
    {
      "id": "osm/123456",
      "name": "公共厕所",
      "lat": 39.9042,
      "lng": 116.4074,
      "address": "北京市东城区xxx路",
      "type": "public",
      "accessible": true,
      "free": true,
      "openingHours": "24/7",
      "facilities": ["wheelchair", "babyChanging"],
      "distance": 150
    }
  ],
  "total": 42
}
```

## 数据源配置

### OpenStreetMap Overpass API
```typescript
const OVERPASS_API = "https://overpass-api.de/api/interpreter";

const query = `
  [out:json][timeout:25];
  (
    node["amenity"="toilets"](${lat1},${lng1},${lat2},${lng2});
    way["amenity"="toilets"](${lat1},${lng1},${lat2},${lng2});
  );
  out body;
  >;
  out skel qt;
`;
```

## 环境变量

```env
# Mapbox
NEXT_PUBLIC_MAPBOX_TOKEN=pk.xxx

# Overpass API (可选，有速率限制)
OVERPASS_API_URL=https://overpass-api.de/api/interpreter

# Vercel KV (可选，用于缓存)
KV_REST_API_URL=https://xxx.upstash.io
KV_REST_API_TOKEN=xxx
```

## 决策记录

### 技术决策
1. **地图选择**: Mapbox GL JS (性能好，支持 3D) vs Leaflet (轻量，免费)
   - 决策: 先用 Leaflet + OpenStreetMap，降低初期成本
2. **数据缓存**: Vercel KV vs 内存缓存
   - 决策: MVP 阶段用内存缓存，后期加 Vercel KV
3. **状态管理**: React Context vs Zustand
   - 决策: React Context 足够，保持简单

### 架构决策
1. **API 路由**: Next.js API Routes (简单) vs 独立后端 (灵活)
   - 决策: Next.js API Routes，减少运维复杂度
2. **部署**: Vercel (免费) vs 自建服务器
   - 决策: Vercel，快速上线

## 测试策略

### 单元测试
- Overpass API 查询构建
- 距离计算工具函数
- 数据格式化函数

### 集成测试
- API 路由测试
- 地图组件渲染测试

### E2E 测试 (后期)
- 搜索流程测试
- 导航功能测试

## 范围外 (Out of Scope)

- 用户账户系统
- 用户评论/评分
- AI 推荐功能
- 离线地图
- 厕所状态实时更新
- 多语言支持 (MVP 只支持中文)

## 后续迭代

### v1.1
- 添加用户评分功能
- 支持厕所照片上传
- 优化搜索算法

### v1.2
- 添加收藏功能
- 历史记录
- 推送通知

### v2.0
- AI 智能推荐
- 语音搜索
- 社区贡献数据
