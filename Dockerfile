# ============================================
# Stage 1: Build the Frontend
# ============================================
FROM node:20-alpine AS frontend-build

WORKDIR /app/frontend

# Copy frontend package files and install dependencies
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci

# Copy frontend source and build it
COPY frontend/ ./
RUN npm run build

# ============================================
# Stage 2: Production Backend
# ============================================
FROM node:20-alpine

WORKDIR /app

# Copy backend package files and install production dependencies only
COPY backend/package.json backend/package-lock.json ./
RUN npm ci --omit=dev

# Copy backend source code
COPY backend/ ./

# Copy the built frontend into the backend's public directory
COPY --from=frontend-build /app/frontend/dist ./public

# Expose the server port
EXPOSE 3000

# Start the server
CMD ["node", "server.js"]
