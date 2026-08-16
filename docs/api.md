# API 文档

## 基础信息
- 基础URL: `http://localhost:5000/api/v1`
- 数据格式: JSON
- 认证: 无需认证（MVP版本）

## 端点列表

### 1. 获取附近厕所
```
GET /toilets/nearby
```

**参数:**
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| lng | number | 是 | 用户经度 |
| lat | number | 是 | 用户纬度 |
| radius | number | 否 | 查询半径(米)，默认2000 |

**响应示例:**
```json
{
  "success": true,
  "count": 5,
  "data": [
    {
      "_id": "64f1a2b3c4d5e6f7a8b9c0d1",
      "osmId": "123456789",
      "name": "公共厕所",
      "location": {
        "type": "Point",
        "coordinates": [116.397128, 39.916527]
      },
      "address": "北京市东城区东长安街",
      "openingHours": "24/7",
      "accessibility": true,
      "wheelchairAccessible": true,
      "babyFacility": false,
      "free": true,
      "lastUpdated": "2024-01-15T10:30:00Z"
    }
  ]
}
```

### 2. 获取厕所详情
```
GET /toilets/:id
```

**参数:**
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| id | string | 是 | 厕所ID |

**响应示例:**
```json
{
  "success": true,
  "data": {
    "_id": "64f1a2b3c4d5e6f7a8b9c0d1",
    "osmId": "123456789",
    "name": "公共厕所",
    "location": {
      "type": "Point",
      "coordinates": [116.397128, 39.916527]
    },
    "address": "北京市东城区东长安街",
    "openingHours": "24/7",
    "accessibility": true,
    "wheelchairAccessible": true,
    "babyFacility": false,
    "free": true,
    "lastUpdated": "2024-01-15T10:30:00Z"
  }
}
```

### 3. 触发数据同步
```
POST /sync
```

**请求体:** 无

**响应示例:**
```json
{
  "success": true,
  "message": "数据同步已启动",
  "syncId": "sync_1234567890"
}
```

## 错误响应
```json
{
  "success": false,
  "error": "错误信息"
}
```

常见错误码：
- 400: 请求参数错误
- 404: 资源不存在
- 500: 服务器内部错误

## 数据模型

### Toilet
```typescript
{
  _id: string;           // MongoDB ID
  osmId: string;         // OpenStreetMap ID
  name: string;          // 厕所名称
  location: {
    type: 'Point';
    coordinates: [number, number]; // [经度, 纬度]
  };
  address?: string;      // 地址
  openingHours?: string; // 开放时间
  accessibility: boolean; // 是否无障碍
  wheelchairAccessible: boolean; // 轮椅通道
  babyFacility: boolean; // 母婴设施
  free: boolean;         // 是否免费
  lastUpdated: Date;     // 最后更新时间
}
```

## 使用示例

### JavaScript fetch
```javascript
// 获取附近厕所
const response = await fetch(
  'http://localhost:5000/api/v1/toilets/nearby?lng=116.397128&lat=39.916527&radius=1000'
);
const data = await response.json();
console.log(data);
```

### cURL
```bash
# 获取附近厕所
curl "http://localhost:5000/api/v1/toilets/nearby?lng=116.397128&lat=39.916527&radius=1000"

# 获取厕所详情
curl "http://localhost:5000/api/v1/toilets/64f1a2b3c4d5e6f7a8b9c0d1"
```