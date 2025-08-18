# ---------- build ----------
    FROM node:20-bullseye-slim AS build
    WORKDIR /app
    
    RUN echo "optional=true\nignore-scripts=false" > .npmrc
    
    COPY package.json package-lock.json ./
    RUN npm ci --include=optional
    
    # کپی سورس
    COPY . .
    
    # ✨ این خط را اضافه کن: مقادیر production در زمان build تزریق می‌شوند
    # اگر فایل .env.production نداری، این خط را حذف کن
    COPY cms/.env.production .env
    
    # (اختیاری شما که گذاشته بودی)
    RUN npm ci --include=optional
    RUN npm rebuild lightningcss --verbose
    
    RUN npx next telemetry disable
    RUN npm run build
    
    # ---------- runner ----------
    FROM node:20-bullseye-slim AS runner
    WORKDIR /app
    ENV NODE_ENV=production
    ENV PORT=3000
    
    # همه خروجی build و سورس لازم را می‌آورد (الگوی خودت را نگه داشتم)
    COPY --from=build /app ./
    CMD ["npx", "next", "start", "-p", "3000"]
    