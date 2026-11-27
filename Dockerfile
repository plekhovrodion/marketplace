# --- сборка интерфейса ---
FROM node:24-slim AS web
WORKDIR /web
COPY web/package.json web/package-lock.json ./
RUN npm ci
COPY web/ ./
RUN npm run build

# --- сервис ---
FROM node:24-slim
WORKDIR /app
ENV NODE_ENV=production HOST=0.0.0.0 PORT=5178 REQUIRE_AUTH=1 DB_PATH=/var/lib/obzvon/obzvon.db
COPY package.json server.js ./
COPY --from=web /web/dist ./public
COPY data/clubs*.json ./data/
RUN mkdir -p /var/lib/obzvon && chown -R node:node /var/lib/obzvon /app
USER node
VOLUME /var/lib/obzvon
EXPOSE 5178
HEALTHCHECK --interval=30s --timeout=5s CMD node -e "fetch('http://127.0.0.1:5178/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "server.js"]
