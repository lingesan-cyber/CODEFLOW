FROM node:20-bookworm AS backend

RUN apt-get update && apt-get install -y --no-install-recommends \
    python3 \
    default-jdk \
    gcc \
    g++ \
    gdb \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY backend/package.json backend/package-lock.json* ./
RUN npm ci --only=production

COPY backend/ .

RUN useradd -m -u 1001 codeflow && \
    mkdir -p /app/temp && \
    chown -R codeflow:codeflow /app

USER codeflow

EXPOSE 3001

CMD ["node", "src/index.js"]
