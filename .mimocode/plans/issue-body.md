## Problem Statement

需要构建一个 Web 应用，帮助用户在中国一线城市快速找到附近的公共厕所。现有开源项目要么功能过于复杂（移动端为主），要么数据源有限（仅限特定地区），需要一个轻量级、可快速部署的 Web 解决方案。

## Solution

基于 Next.js + TypeScript + Tailwind CSS 构建响应式 Web 应用，使用 OpenStreetMap Overpass API 作为数据源，提供地图展示、搜索筛选、厕所详情和导航功能。

### 技术架构
- **前端**: Next.js 14 (App Router) + TypeScript + Tailwind CSS
- **地图**: Leaflet + OpenStreetMap (免费，无 token 限制)
- **数据源**: OpenStreetMap Overpass API
- **部署**: Vercel (免费额度)

### 核心功能
1. 地图展示附近厕所标记
2. 基于位置搜索和筛选
3. 厕所详情（地址、设施、营业时间）
4. 一键跳转导航（高德/百度/Google Maps）
5. 响应式设计（PC + 移动端）

## Commits

### Phase 1: 项目初始化 (Day 1)
1. `feat: initialize Next.js project with TypeScript and Tailwind`
2. `feat: configure ESLint and Prettier`
3. `feat: set up project structure (components, hooks, utils, types)`

### Phase 2: 地图集成 (Day 2-3)
4. `feat: add Leaflet and react-leaflet dependencies`
5. `feat: implement geolocation hook for user position`
6. `feat: create MapContainer component with OpenStreetMap tiles`
7. `feat: add map controls (zoom, geolocate)`
8. `feat: style map container for responsive layout`

### Phase 3: Overpass API 集成 (Day 4-5)
9. `feat: create Overpass API client utility`
10. `feat: implement toilet search by bounding box`
11. `feat: add TypeScript types for toilet properties`
12. `feat: create API route for fetching toilets`
13. `feat: implement server-side caching`

### Phase 4: 搜索与筛选 (Day 6-7)
14. `feat: create SearchBar component`
15. `feat: implement FilterDropdown for toilet types`
16. `feat: add sort by distance functionality`
17. `feat: create ToiletList component`

### Phase 5: 厕所详情 (Day 8-9)
18. `feat: create ToiletDetail modal component`
19. `feat: display toilet properties (hours, facilities)`
20. `feat: add navigation button to external maps`
21. `feat: implement marker clustering for dense areas`

### Phase 6: 响应式优化 (Day 10-11)
22. `feat: implement mobile-first responsive layout`
23. `feat: add bottom sheet for mobile toilet list`
24. `feat: optimize touch interactions`
25. `feat: add loading and error states`

### Phase 7: 测试与部署 (Day 12-14)
26. `test: add unit tests for Overpass API client`
27. `test: add integration tests for search`
28. `feat: configure Vercel deployment`
29. `docs: update README with setup instructions`

## Decision Document

### 技术决策
1. **地图库**: 选择 Leaflet + OpenStreetMap（免费，无 token 限制），而非 Mapbox（需付费 token）
2. **数据缓存**: MVP 阶段用内存缓存，后期可加 Vercel KV
3. **状态管理**: React Context 足够，保持简单
4. **API 路由**: Next.js API Routes，减少运维复杂度

### 架构决策
1. **前后端一体**: Next.js 全栈框架，部署简单
2. **数据源**: OpenStreetMap Overpass API，免费且覆盖全球
3. **部署平台**: Vercel，免费额度足够 MVP 使用

### 数据模型
```typescript
interface Toilet {
  id: string;
  name: string;
  lat: number;
  lng: number;
  address?: string;
  type: 'public' | 'commercial' | 'accessible';
  accessible: boolean;
  free: boolean;
  openingHours?: string;
  facilities: string[];
  distance?: number;
}
```

## Testing Decisions

### 测试策略
- **单元测试**: Overpass API 查询构建、距离计算、数据格式化
- **集成测试**: API 路由、组件渲染
- **E2E 测试**: 后期添加，使用 Playwright

### 测试工具
- Jest + React Testing Library
- MSW (Mock Service Worker) 用于 API mock

## Out of Scope

- 用户账户系统
- 用户评论/评分功能
- AI 智能推荐
- 离线地图支持
- 厕所状态实时更新
- 多语言支持（MVP 只支持中文）
- 后端数据库（使用 API 直接查询）

## Further Notes

### 数据覆盖说明
- OpenStreetMap 在中国一线城市的厕所数据覆盖率约 60-70%
- 可后期补充本地数据源
- 支持用户贡献数据（v1.1 迭代）

### 性能考虑
- Overpass API 有速率限制（约 10 请求/分钟）
- 需要实现服务端缓存
- 前端使用 marker clustering 优化大量标记渲染

### 成本估算
- Vercel: 免费额度（100GB 带宽/月）
- Mapbox: 免费额度 50,000 次加载/月（如选用）
- 域名: 约 ¥50-100/年（可选）
