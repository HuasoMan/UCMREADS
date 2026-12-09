FROM node:20-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY server.js ./
COPY src ./src
COPY db ./db
COPY public ./public
USER node
EXPOSE 3000
HEALTHCHECK --interval=10s --timeout=3s --start-period=20s --retries=5 \
  CMD wget -qO- http://localhost:3000/api/health || exit 1
# Migra y carga el seed (idempotentes) antes de iniciar.
CMD ["sh", "-c", "node src/db/migrate.js && node src/db/seed.js && node server.js"]
