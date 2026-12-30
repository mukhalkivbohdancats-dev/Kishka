# Образ ЗАПАСНОГО сервера дзвінків Kishka-call (Google Cloud Run або будь-який хостинг із Docker).
# Збирається з папки calls/ (Cloud Run: Source location -> calls/ або gcloud run deploy kishka-call --source calls).
FROM node:20-slim
WORKDIR /app
COPY package.json ./
RUN npm install --omit=dev --no-audit --no-fund
COPY server.js relay.js ./
ENV NODE_ENV=production
ENV PORT=8080
EXPOSE 8080
CMD ["node", "server.js"]
