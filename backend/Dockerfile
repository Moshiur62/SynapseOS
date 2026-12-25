FROM node:22-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN DATABASE_URL="postgresql://build:build@127.0.0.1:5432/synapseos" npm run db:generate && npm run build

FROM node:22-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY src ./src
COPY prisma ./prisma
COPY prisma.config.ts ./
COPY package*.json ./
EXPOSE 5000
CMD ["sh", "-c", "npx prisma migrate deploy && node dist/src/server.js"]
