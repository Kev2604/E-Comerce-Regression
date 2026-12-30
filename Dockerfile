FROM node:24-bookworm-slim
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev --ignore-scripts
COPY public ./public
COPY server.js .
ENV HOST=0.0.0.0
EXPOSE 4175
CMD ["node","server.js"]
