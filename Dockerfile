# ============================================================
# AutoGestão Serviços — Produção (API Python + Frontend estático)
# Sem localStorage de dados de negócio. SQLite = fonte da verdade.
# ============================================================

# ---------- Stage 1: Build do frontend ----------
FROM node:20-alpine AS frontend-builder

WORKDIR /app

# Ferramentas para reparo eventual do App.tsx
RUN apk add --no-cache curl python3

# Copia apenas manifests para cache de dependências
COPY package.json package-lock.json* ./

# Instala dependências (plugin-react 5.x + Vite 6.x são compatíveis)
RUN npm install --legacy-peer-deps --no-audit --no-fund

COPY index.html vite.config.ts tsconfig.json ./
COPY src ./src
COPY scripts/fix-app-backup.sh ./scripts/fix-app-backup.sh

# Se App.tsx estiver corrompido (PLACEHOLDER/LOADING), restaura do commit bom
RUN if ! grep -q 'export default function App' src/App.tsx 2>/dev/null; then \
      echo '[build] App.tsx inválido — restaurando...' && \
      chmod +x scripts/fix-app-backup.sh && \
      sh scripts/fix-app-backup.sh && \
      grep -q 'export default function App' src/App.tsx; \
    fi

# Garante módulo de backup (download/restore)
RUN if [ ! -f src/backupHandlers.ts ]; then \
      curl -fsSL -o src/backupHandlers.ts \
        "https://raw.githubusercontent.com/ricardrrs/AutoGestao-SaaS/main/src/backupHandlers.ts"; \
    fi

RUN npm run build

# ---------- Stage 2: Runtime Python + Gunicorn ----------
FROM python:3.12-slim AS runtime

WORKDIR /app

RUN apt-get update && apt-get install -y --no-install-recommends \
    curl \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt gunicorn

COPY python ./python
COPY app.py ./
COPY wsgi.py ./
COPY data ./data

COPY --from=frontend-builder /app/dist ./dist

RUN mkdir -p /app/data && chmod 777 /app/data

ENV PYTHONUNBUFFERED=1
ENV PORT=3000
ENV HOST=0.0.0.0
ENV FLASK_DEBUG=0

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=25s --retries=3 \
  CMD curl -f http://127.0.0.1:3000/api/health || exit 1

CMD ["gunicorn", \
     "--bind", "0.0.0.0:3000", \
     "--workers", "2", \
     "--threads", "1", \
     "--timeout", "120", \
     "--access-logfile", "-", \
     "--error-logfile", "-", \
     "wsgi:app"]
