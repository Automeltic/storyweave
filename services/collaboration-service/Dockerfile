FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
COPY packages/shared ./packages/shared
COPY services/collaboration-service ./services/collaboration-service
RUN npm ci
RUN npm run build -w packages/shared
RUN npm run build -w services/collaboration-service

FROM node:20-alpine AS runner
WORKDIR /app
COPY --from=builder /app/packages/shared/dist ./packages/shared/dist
COPY --from=builder /app/packages/shared/package.json ./packages/shared/package.json
COPY --from=builder /app/services/collaboration-service/dist ./services/collaboration-service/dist
COPY --from=builder /app/services/collaboration-service/package.json ./services/collaboration-service/package.json
COPY --from=builder /app/node_modules ./node_modules
EXPOSE 4004
CMD ["node", "services/collaboration-service/dist/index.js"]
