FROM python:3.11-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    WEB_MODE=true \
    HOST=0.0.0.0 \
    PORT=8000 \
    CATALOGADOR_DATA_DIR=/app/data

WORKDIR /app

# Dependencias de sistema para pillow/lxml e healthcheck
RUN apt-get update && apt-get install -y --no-install-recommends \
    libxml2 \
    libxslt1.1 \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY backend/ ./backend/
COPY crawler/ ./crawler/
COPY database/ ./database/
COPY scripts/ ./scripts/

RUN mkdir -p /app/data/storage/products /app/data/storage/catalogs

EXPOSE 8000

CMD ["sh", "-c", "uvicorn backend.app.main:app --host 0.0.0.0 --port ${PORT:-8000}"]
