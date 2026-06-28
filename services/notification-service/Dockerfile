FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
COPY packages/shared ./packages/shared
COPY services/notification-service ./services/notification-service
RUN npm ci
RUN npm run build -w packages/shared
RUN npm run build -w services/notification-service

FROM node:20-alpine AS runner
WORKDIR /app
COPY --from=builder /app/packages/shared/dist ./packages/shared/dist
COPY --from=builder /app/packages/shared/package.json ./packages/shared/package.json
COPY --from=builder /app/services/notification-service/dist ./services/notification-service/dist
COPY --from=builder /app/services/notification-service/package.json ./services/notification-service/package.json
COPY --from=builder /app/node_modules ./node_modules
EXPOSE 4007
CMD ["node", "services/notification-service/dist/index.js"]
