FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
COPY packages/shared ./packages/shared
COPY services/plugin-service ./services/plugin-service
RUN npm ci
RUN npm run build -w packages/shared
RUN npm run build -w services/plugin-service

FROM node:20-alpine AS runner
WORKDIR /app
COPY --from=builder /app/packages/shared/dist ./packages/shared/dist
COPY --from=builder /app/packages/shared/package.json ./packages/shared/package.json
COPY --from=builder /app/services/plugin-service/dist ./services/plugin-service/dist
COPY --from=builder /app/services/plugin-service/package.json ./services/plugin-service/package.json
COPY --from=builder /app/node_modules ./node_modules
EXPOSE 4006
CMD ["node", "services/plugin-service/dist/index.js"]
