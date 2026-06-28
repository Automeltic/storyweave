FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
COPY packages/shared ./packages/shared
COPY services/auth-service ./services/auth-service
RUN npm ci
RUN npm run build -w packages/shared
RUN npm run build -w services/auth-service

FROM node:20-alpine AS runner
WORKDIR /app
COPY --from=builder /app/packages/shared/dist ./packages/shared/dist
COPY --from=builder /app/packages/shared/package.json ./packages/shared/package.json
COPY --from=builder /app/services/auth-service/dist ./services/auth-service/dist
COPY --from=builder /app/services/auth-service/package.json ./services/auth-service/package.json
COPY --from=builder /app/node_modules ./node_modules
EXPOSE 4001
CMD ["node", "services/auth-service/dist/index.js"]
