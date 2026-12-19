# ============================================================
# AutoGestão Serviços — Produção (API Python + Frontend estático)
# Sem localStorage de dados de negócio. SQLite = fonte da verdade.
# ============================================================

# ---------- Stage 1: Build do frontend ----------
FROM node:20-alpine AS frontend-builder

WORKDIR /app

# Copia apenas manifests para cache de dependências
COPY package.json package-lock.json* ./

# Instala dependências (plugin-react 5.x + Vite 6.x são compatíveis)
RUN npm install --legacy-peer-deps --no-audit --no-fund

COPY index.html vite.config.ts tsconfig.json ./
COPY src ./src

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
