FROM node:22-alpine

WORKDIR /app
ENV NODE_ENV=production

COPY package*.json ./
RUN npm ci --omit=dev --no-audit --no-fund

COPY src ./src
COPY uploads ./uploads

RUN chown -R node:node /app
USER node

EXPOSE 3000
CMD ["node", "src/index.js"]
