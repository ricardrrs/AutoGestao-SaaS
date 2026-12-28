# ============================================================
# AutoGestão Serviços — Produção (API Python + Frontend estático)
# ============================================================

FROM node:20-alpine AS frontend-builder

WORKDIR /app

COPY package.json package-lock.json* ./
RUN npm install --legacy-peer-deps --no-audit --no-fund

COPY index.html vite.config.ts tsconfig.json ./
COPY src ./src

# App.tsx completo deve estar em src/. Fallback: monta de partes gzip+base64.
RUN set -e; \
    if ! grep -q "export default function App" src/App.tsx 2>/dev/null; then \
      if ls src/.repair/App.gz.b64.?? >/dev/null 2>&1; then \
        echo "Restoring App.tsx from src/.repair/App.gz.b64.??"; \
        cat src/.repair/App.gz.b64.?? | base64 -d | gzip -d > src/App.tsx; \
      elif ls src/.repair/App.gz.b64.* >/dev/null 2>&1; then \
        echo "Restoring App.tsx from src/.repair/App.gz.b64.*"; \
        cat src/.repair/App.gz.b64.* | base64 -d | gzip -d > src/App.tsx; \
      else \
        echo "ERROR: App.tsx missing default export and no repair parts"; exit 1; \
      fi; \
    fi; \
    echo "App.tsx ready:"; wc -c src/App.tsx; \
    grep -q "export default function App" src/App.tsx

RUN npm run build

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