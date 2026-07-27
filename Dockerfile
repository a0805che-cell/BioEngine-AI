# 多階段生產環境 Dockerfile
FROM node:20-alpine AS builder

WORKDIR /app

# 複製依賴描述檔
COPY package*.json tsconfig*.json vite.config.ts ./

# 安裝依賴套件
RUN npm ci

# 複製專案原始碼
COPY . .

# 執行正式版編譯打包
RUN npm run build

# 生產環境運行階段
FROM node:20-alpine AS runner

WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3000

# 複製編譯產物
COPY --from=builder /app/package*.json ./
COPY --from=builder /app/dist ./dist

# 僅安裝生產依賴
RUN npm ci --only=production

EXPOSE 3000

# 啟動正式伺服器
CMD ["npm", "start"]
