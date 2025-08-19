# ---------- deps ----------
    FROM node:20-bullseye-slim AS deps
    WORKDIR /app
    
    # نصب سبک‌تر؛ گزارش و audit هم غیرفعال
    ENV NPM_CONFIG_FUND=false \
        NPM_CONFIG_AUDIT=false \
        NPM_CONFIG_PROGRESS=false
    
    COPY package.json package-lock.json ./
    # نکته: devDependencies لازم است برای build، پس NODE_ENV=production اینجا نمی‌گذاریم
    # optionalها را نصب نکن تا بسته‌های سنگینی مثل sharp وارد نشوند
    RUN npm ci --omit=optional
    
    # ---------- builder ----------
    FROM node:20-bullseye-slim AS builder
    WORKDIR /app
    
    # محدودیت رم در مرحله‌ی build
    ENV NODE_ENV=production \
        NEXT_TELEMETRY_DISABLED=1 \
        NEXT_DISABLE_SOURCEMAPS=1 \
        NODE_OPTIONS="--max-old-space-size=512"
    
    # node_modules از مرحله deps بیار
    COPY --from=deps /app/node_modules ./node_modules
    
    # سورس پروژه
    COPY . .
    
    # اگر واقعا فایل env.production داری، آن را کپی کن؛ در غیر اینصورت این خط را حذف کن
    # COPY env.production .env
    
    # ESLint را رد کن تا رم کمتر مصرف شود
    RUN npx next telemetry disable
    RUN npm run build -- --no-lint
    
    # ---------- runner ----------
    FROM node:20-bullseye-slim AS runner
    WORKDIR /app
    
    ENV NODE_ENV=production \
        NEXT_TELEMETRY_DISABLED=1 \
        PORT=3000 \
        NODE_OPTIONS="--max-old-space-size=256"
    
    # فقط فایل‌های لازم برای اجرای اپ
    COPY --from=builder /app/.next ./.next
    COPY --from=builder /app/node_modules ./node_modules
    COPY --from=builder /app/package.json ./package.json
    COPY --from=builder /app/public ./public
    
    EXPOSE 3000
    CMD ["npx", "next", "start", "-p", "3000"]
    