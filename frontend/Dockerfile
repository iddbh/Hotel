# ============================================
# 前端 Dockerfile — 多阶段构建
# 阶段1: Node 编译 React 应用
# 阶段2: Nginx 提供静态文件 + API 反向代理
# ============================================

# ---------- 阶段1: 构建 ----------
FROM node:18-alpine AS builder

WORKDIR /build
# 先复制依赖文件，利用 Docker 缓存层
COPY package.json package-lock.json ./
RUN npm ci --silent

# 复制源码并构建
COPY public ./public
COPY src ./src
RUN npm run build

# ---------- 阶段2: 运行 ----------
FROM nginx:alpine

# 复制 nginx 配置（含 API 代理规则）
COPY nginx.conf /etc/nginx/conf.d/default.conf

# 复制构建产物到 nginx 静态文件目录
COPY --from=builder /build/build /usr/share/nginx/html

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
