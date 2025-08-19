# ---------- deps ----------
    FROM node:20-bullseye-slim AS deps
    WORKDIR /app
    
    # به‌جای دو بار نصب، یک بار نصب کامل انجام بده
    COPY package.json package-lock.json ./
    # اسکریپت‌ها لازم‌اند، optional هم اگر نیاز داری فعال می‌ماند
    RUN npm ci --include=optional
    
    # ---------- builder ----------
    FROM node:20-bullseye-slim AS builder
    WORKDIR /app
    
    # تنظیمات کم‌کردن مصرف حافظه در build
    ENV NEXT_TELEMETRY_DISABLED=1 \
        NEXT_SKIP_TYPECHECK=1 \ 
        NODE_ENV=production \
        NODE_OPTIONS="--max-old-space-size=1024" \
        NEXT_DISABLE_SOURCEMAPS=1
    
    COPY --from=deps /app/node_modules ./node_modules
    COPY . .
    
    # اگر واقعا env.production داری:
    # COPY env.production .env
    
    # اگر lightningcss واقعا لازم نیست، این خط را حذف کن
    # RUN npm rebuild lightningcss --verbose
    
    RUN npm run build
    
    # ---------- runner ----------
    FROM node:20-bullseye-slim AS runner
    WORKDIR /app
    ENV NODE_ENV=production
    ENV PORT=3000
    ENV NEXT_TELEMETRY_DISABLED=1
    
    # فقط آرتیفکت‌های لازم برای اجرای standalone را کپی کن
    # ساختار توسط next.‌js تولید می‌شود
    COPY --from=builder /app/.next/standalone ./
    COPY --from=builder /app/.next/static ./.next/static
    COPY --from=builder /app/public ./public
    
    # اگر اپ تو با فایل‌های دیگری (مثلا locales) نیاز دارد، اضافه کن:
    # COPY --from=builder /app/locales ./locales
    
    # در صورت نیاز به محدود کردن رمِ Node در زمان اجرا:
    ENV NODE_OPTIONS="--max-old-space-size=256"
    
    EXPOSE 3000
    CMD ["node", "server.js"]