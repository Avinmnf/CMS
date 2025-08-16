# ---------- build ----------
    FROM node:20-bullseye-slim AS build
    WORKDIR /app
    
    # اگر .npmrc داری که optional=false یا ignore-scripts=true ست می‌کند، قبل از نصب override کن:
    # RUN printf "optional=true\nignore-scripts=false\n" > .npmrc
    
    COPY package.json package-lock.json ./
    RUN npm ci --include=optional
    
    # بعد از COPY سورس، دوباره نصب تا هر patch لاک‌فایل توسط Next برطرف شود
    COPY . .
    RUN npm ci --include=optional
    RUN npm rebuild lightningcss --verbose
    RUN npx next telemetry disable
    RUN npm run build
    
    # ---------- runner ----------
    FROM node:20-bullseye-slim AS runner
    WORKDIR /app
    ENV NODE_ENV=production PORT=3000
    
    # اگر خروجی standalone داری بهتره از اون کپی کنی؛ در غیر این صورت کل پروژه‌ی build‌شده:
    COPY --from=build /app ./
    CMD ["npx","next","start","-p","3000"]
    