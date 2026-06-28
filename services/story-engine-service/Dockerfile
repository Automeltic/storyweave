FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
COPY packages/shared ./packages/shared
COPY services/story-engine-service ./services/story-engine-service
RUN npm ci
RUN npm run build -w packages/shared
RUN npm run build -w services/story-engine-service

FROM node:20-alpine AS runner
WORKDIR /app
COPY --from=builder /app/packages/shared/dist ./packages/shared/dist
COPY --from=builder /app/packages/shared/package.json ./packages/shared/package.json
COPY --from=builder /app/services/story-engine-service/dist ./services/story-engine-service/dist
COPY --from=builder /app/services/story-engine-service/package.json ./services/story-engine-service/package.json
COPY --from=builder /app/node_modules ./node_modules
EXPOSE 4003
CMD ["node", "services/story-engine-service/dist/index.js"]
