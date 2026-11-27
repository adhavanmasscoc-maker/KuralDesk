FROM node:22-alpine

WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev

COPY index.html server.js router.js ./
COPY api ./api

EXPOSE 3000
CMD ["node", "server.js"]
