# Образ ЗАПАСНОГО сервера Kishka (Google Cloud Run та будь-який хостинг із Docker).
# Той самий код і та сама база Neon (змінна DATABASE_URL), що й на Render, тому акаунти, чати й файли однакові.
#
# Один образ — два сервіси, залежно від змінної ENTRY:
#   ENTRY=server.js        основний сервер: чати, Gemini, ChatGPT, KishkaBlox, ігри (за замовчуванням)
#   ENTRY=blox_server.js   окремий сервер KishkaBlox (лише якщо ви його використовуєте окремо)
# Сервер дзвінків (calls/) збирається окремо: calls/Dockerfile.
# Порт слухається з PORT (Cloud Run сам ставить 8080).
FROM node:20-slim
WORKDIR /app
COPY package.json ./
RUN npm install --omit=dev --omit=optional --no-audit --no-fund
COPY . .
ENV NODE_ENV=production
ENV ENTRY=server.js
# Порт за замовчуванням (Cloud Run / Railway / Koyeb самі підставляють свій PORT; Northflank та інші беруть відкритий порт звідси)
ENV PORT=8080
EXPOSE 8080
CMD ["sh", "-c", "exec node $ENTRY"]
