# Build from the top of the project, because the server shares the rules of chess with the website:  docker build -f server/Dockerfile .
FROM node:24-alpine
WORKDIR /app
COPY server/package.json server/package-lock.json server/
RUN npm ci --omit=dev --prefix server
COPY package.json ./
COPY src/play/match.js src/play/rules.js src/play/openings.js src/play/coaches.js src/play/people.js src/play/
COPY server/index.mjs server/coach.mjs server/share.mjs server/accounts.mjs server/
RUN mkdir -p /data && chown node:node /data
USER node
ENV PORT=5190 DATA=/data/games.db
VOLUME /data
EXPOSE 5190
HEALTHCHECK --interval=30s --timeout=4s CMD wget -qO- http://127.0.0.1:5190/health || exit 1
CMD ["node", "server/index.mjs"]
