FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
COPY packages/shared ./packages/shared
COPY services/api-gateway ./services/api-gateway
RUN npm ci
RUN npm run build -w packages/shared
RUN npm run build -w services/api-gateway

FROM node:20-alpine AS runner
WORKDIR /app
COPY --from=builder /app/packages/shared/dist ./packages/shared/dist
COPY --from=builder /app/packages/shared/package.json ./packages/shared/package.json
COPY --from=builder /app/services/api-gateway/dist ./services/api-gateway/dist
COPY --from=builder /app/services/api-gateway/package.json ./services/api-gateway/package.json
COPY --from=builder /app/node_modules ./node_modules
EXPOSE 4000
CMD ["node", "services/api-gateway/dist/index.js"]
