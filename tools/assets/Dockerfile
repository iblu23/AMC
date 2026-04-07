FROM node:20.19.0-bookworm-slim

RUN apt-get update && apt-get install -y --no-install-recommends \
    python3 \
    python3-pip \
    ca-certificates \
    curl \
    && rm -rf /var/lib/apt/lists/*

RUN pip3 install --no-cache-dir fonttools==4.59.2 brotli==1.1.0

WORKDIR /workspace

COPY package.json package-lock.json* pnpm-lock.yaml* ./
RUN npm ci

COPY . .

CMD ["node", "tools/assets/cli.mjs", "optimize", "--ci", "--fail-on-regression"]
