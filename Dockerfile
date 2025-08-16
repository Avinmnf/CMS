# ---------- deps ----------
    FROM node:20-bullseye-slim AS deps
    WORKDIR /app
    
    # اگر .npmrc اختلال داره، override کن
    RUN echo "optional=true\nignore-scripts=false" > .npmrc
    
    COPY package.json package-lock.json ./
    RUN npm ci --include=optional
    
    # ---------- build ----------
    FROM node:20-bullseye-slim AS build
    WORKDIR /app
    
    # override اختلالی احتمالی .npmrc مجدد
    RUN echo "optional=true\nignore-scripts=false" > .npmrc
    
    COPY . .
    
    # مهم: دوباره نصب کامل تا swc و lightningcss پلتفرم فعلی نصب بشن
    RUN npm ci --include=optional
    
    # تضمینی: اگر lightningcss مشکل داشت، باینری rebuild میشه
    RUN npm rebuild lightningcss --verbose
    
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
    