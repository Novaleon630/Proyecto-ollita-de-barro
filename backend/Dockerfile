# ---------- Etapa 1: compilar ----------
# Imagen oficial de Node 22 (version "alpine" = liviana)
FROM node:22-alpine AS build
WORKDIR /app

# Primero solo package*.json: si no cambian, Docker reutiliza las dependencias ya instaladas
COPY package*.json ./
RUN npm ci

# Luego el resto del codigo y compilamos TypeScript -> JavaScript (carpeta dist/)
COPY . .
RUN npm run build

# ---------- Etapa 2: ejecutar ----------
# Imagen final limpia: solo dist/ y las dependencias de produccion (mas pequena)
FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production

COPY package*.json ./
RUN npm ci --omit=dev

COPY --from=build /app/dist ./dist

# Carpeta donde se guardan las fotos de los platos
RUN mkdir -p uploads/platos

EXPOSE 3000
CMD ["node", "dist/main"]