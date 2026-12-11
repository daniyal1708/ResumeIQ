FROM node:22-alpine AS client-build

WORKDIR /build/client
COPY client/package.json client/package-lock.json ./
RUN npm ci
COPY client/ ./
ARG VITE_API_BASE_URL=/api
ENV VITE_API_BASE_URL=$VITE_API_BASE_URL
RUN npm run build

FROM node:22-alpine AS app

ENV NODE_ENV=production
ENV UPLOAD_DIR=/data/uploads
WORKDIR /app

COPY server/package.json server/package-lock.json ./server/
RUN cd server && npm ci --omit=dev
COPY server/ ./server/
COPY database/schema.sql ./database/schema.sql
COPY --from=client-build /build/client/dist ./client/dist

EXPOSE 5000
CMD ["node", "server/server.js"]
