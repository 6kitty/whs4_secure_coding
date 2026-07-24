# ---- Build stage ----
FROM node:26-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY prisma ./prisma
RUN npx prisma generate
COPY tsconfig.json ./
COPY src ./src
RUN npm run build

# ---- Runtime stage ----
FROM node:26-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production
# 비루트 사용자로 실행 (컨테이너 권한 최소화)
COPY package*.json ./
RUN npm install --omit=dev && npm cache clean --force
COPY prisma ./prisma
RUN npx prisma generate
COPY --from=build /app/dist ./dist
RUN mkdir -p uploads && addgroup -S app && adduser -S app -G app && chown -R app:app /app
USER app
EXPOSE 10000
CMD ["node", "dist/server.js"]
