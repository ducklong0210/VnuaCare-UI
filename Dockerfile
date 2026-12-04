# ============================================================================
# Stage 1: Build VnuaCare-UI (React 19 + Vite 8 trên Node 22)
# ============================================================================
FROM node:22-alpine AS build
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .

# Mặc định để rỗng ("") để UI gọi cùng tên miền qua Nginx proxy (/api -> api:5049)
ARG VITE_API_BASE_URL=""
ENV VITE_API_BASE_URL=${VITE_API_BASE_URL}

RUN npm run build

# ============================================================================
# Stage 2: Serve bằng Nginx (SPA routing + Reverse Proxy /api sang Backend)
# ============================================================================
FROM nginx:1.27-alpine AS final

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
