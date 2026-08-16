# ============================================================
# backend/Dockerfile — 后端服务镜像 (独立构建, 不依赖 monorepo 根)
#
# 构建: docker build -t find-toilets-backend ./backend
# 运行: docker run -p 5000:5000 --env-file .env find-toilets-backend
#
# 注意: 本镜像在 backend/ 目录独立构建, 上下文里没有根 package-lock.json,
# 因此用 `npm install` 而非 `npm ci`; 若将来生成 backend/package-lock.json
# 可改用 `npm ci` 以获得可复现构建。
# ============================================================
FROM node:20-alpine AS builder
WORKDIR /app
COPY package.json ./
RUN npm install
COPY tsconfig.json ./
COPY src ./src
RUN npm run build

FROM node:20-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY package.json ./
RUN npm install --omit=dev
COPY --from=builder /app/dist ./dist
EXPOSE 5000
CMD ["npm", "start"]
