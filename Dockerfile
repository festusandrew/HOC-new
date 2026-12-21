# Build stage
FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build   # produces dist/ with Vite assets

# Runtime stage
FROM node:20-alpine
WORKDIR /app

# Copy compiled front‑end from builder
COPY --from=builder /app/dist ./dist

# Copy server code and install its deps
COPY server ./server
WORKDIR /app/server
RUN npm ci

# Expose the API port (default 5000)
EXPOSE 5000

# Start the API
CMD ["node", "src/server.js"]
