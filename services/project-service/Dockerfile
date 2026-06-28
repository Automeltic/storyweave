FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
COPY packages/shared ./packages/shared
COPY services/project-service ./services/project-service
RUN npm ci
RUN npm run build -w packages/shared
RUN npm run build -w services/project-service

FROM node:20-alpine AS runner
WORKDIR /app
COPY --from=builder /app/packages/shared/dist ./packages/shared/dist
COPY --from=builder /app/packages/shared/package.json ./packages/shared/package.json
COPY --from=builder /app/services/project-service/dist ./services/project-service/dist
COPY --from=builder /app/services/project-service/package.json ./services/project-service/package.json
COPY --from=builder /app/node_modules ./node_modules
EXPOSE 4002
CMD ["node", "services/project-service/dist/index.js"]
