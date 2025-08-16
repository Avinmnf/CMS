# ---------- build ----------
    FROM node:20-bullseye-slim AS build
    WORKDIR /app
    
    # مطمئن شو config npm درست باشه
    RUN echo "optional=true\nignore-scripts=false" > .npmrc
    
    COPY package.json package-lock.json ./
    RUN npm ci --include=optional
    
    COPY . .
    
    # دوباره نصب بعد از patch lockfile توسط next
    RUN npm ci --include=optional
    
    # تضمینی برای lightningcss باینری
    RUN npm rebuild lightningcss --verbose
    
    RUN npx next telemetry disable
    RUN npm run build
    
    # ---------- runner ----------
    FROM node:20-bullseye-slim AS runner
    WORKDIR /app
    ENV NODE_ENV=production
    ENV PORT=3000
    
    COPY --from=build /app ./
    CMD ["npx", "next", "start", "-p", "3000"]
    