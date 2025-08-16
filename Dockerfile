# ---------- deps ----------
    FROM node:20-bullseye-slim AS deps
    WORKDIR /app
    
    # مطمئن شو optional dependencies و postinstall اجرا می‌شن
    RUN echo "optional=true\nignore-scripts=false" > .npmrc
    
    COPY package.json package-lock.json ./
    RUN npm ci --include=optional
    
    # ---------- build ----------
    FROM node:20-bullseye-slim AS build
    WORKDIR /app
    
    # دوباره npm config
    RUN echo "optional=true\nignore-scripts=false" > .npmrc
    
    # اول فقط فایل‌های پکیج‌ها رو از مرحله قبل بیار
    COPY --from=deps /app/node_modules ./node_modules
    COPY --from=deps /app/package.json ./package.json
    COPY --from=deps /app/package-lock.json ./package-lock.json
    
    # بعد کل سورس پروژه رو کپی کن
    COPY . .
    
    # چون Next ممکنه lockfile رو patch کنه (swc)، دوباره npm ci بزن
    RUN npm ci --include=optional
    
    # fix lightningcss
    RUN npm rebuild lightningcss --verbose
    
    # build
    RUN npx next telemetry disable
    RUN npm run build
    
    # ---------- runner ----------
    FROM node:20-bullseye-slim AS runner
    WORKDIR /app
    
    ENV NODE_ENV=production
    ENV PORT=3000
    
    COPY --from=build /app ./
    
    EXPOSE 3000
    CMD ["npx", "next", "start", "-p", "3000"]
    