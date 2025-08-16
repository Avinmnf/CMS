# ---------- deps ----------
    FROM node:20-bullseye-slim AS deps
    WORKDIR /app
    COPY package.json package-lock.json ./
    RUN npm ci
    
    # ---------- build ----------
    FROM node:20-bullseye-slim AS build
    WORKDIR /app
    COPY . .
    # مهم: دوباره نصب تا باینری‌های پلتفرم اضافه شوند
    RUN npm ci
    RUN npx next telemetry disable
    RUN npm run build
    
    # ---------- runner ----------
    FROM node:20-bullseye-slim AS runner
    WORKDIR /app
    ENV NODE_ENV=production PORT=3000
    # اگر خروجی standalone داری، بهتره از اون استفاده کنی (ایمیج کوچک‌تر):
    # COPY --from=build /app/.next/standalone ./
    # COPY --from=build /app/public ./public
    # COPY --from=build /app/.next/static ./.next/static
    # CMD ["node","server.js"]
    
    # در غیراینصورت کل پروژه‌ی build‌شده:
    COPY --from=build /app ./
    CMD ["npx","next","start","-p","3000"]
    