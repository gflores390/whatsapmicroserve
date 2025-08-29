FROM node:23-slim

# Instala zonas horarias y dependencias del sistema (incluido Chromium)
RUN apt-get update && apt-get install -y \
    chromium \
    libglib2.0-0 \
    libnspr4 \
    libnss3 \
    libdbus-1-3 \
    libatk-bridge2.0-0 \
    libcups2 \
    libxkbcommon-x11-0 \
    libxcomposite1 \
    libxdamage1 \
    libxfixes3 \
    libxrandr2 \
    libgbm1 \
    libcairo2 \
    libpango-1.0-0 \
    libgtk-3-0 \
    libasound2 \
    libappindicator3-1 \
    libu2f-udev \
    fonts-liberation \
    fonts-freefont-ttf \
    xdg-utils \
    tzdata \
    procps \
    && ln -snf /usr/share/zoneinfo/America/La_Paz /etc/localtime \
    && echo "America/La_Paz" > /etc/timezone \
    && rm -rf /var/lib/apt/lists/*

ENV TZ=America/La_Paz
ENV PUPPETEER_SKIP_CHROMIUM_DOWNLOAD=true
ENV PUPPETEER_EXECUTABLE_PATH=/usr/bin/chromium
ENV NODE_ENV=development

WORKDIR /app

# Instala herramientas globales
RUN npm install -g @nestjs/cli typescript

# Copia archivos y dependencias
COPY package*.json ./
RUN npm install
RUN npm install @wppconnect-team/wppconnect

COPY . .
COPY .env .env

EXPOSE 3000

# Ejecuta Nest en modo desarrollo con Puppeteer sin sandbox (clave para Docker)
CMD ["sh", "-c", "npm run start:dev -- --no-sandbox"]
