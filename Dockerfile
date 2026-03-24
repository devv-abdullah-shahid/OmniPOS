# Stage 1: Build the React frontend
FROM node:18-alpine AS build
WORKDIR /app

# Copy dependency files
COPY package*.json ./
RUN npm install

# Copy all source files and build
COPY . .
RUN npm run build

# Stage 2: Setup the production Node server
FROM node:18-alpine
WORKDIR /app

# Install only production dependencies
COPY package*.json ./
RUN npm install --omit=dev

# Copy the server file
COPY server.js ./

# Copy the built React app from Stage 1
COPY --from=build /app/dist ./dist

# Ensure the required directories exist inside the container
RUN mkdir -p data uploads

# Expose the API and Web port
EXPOSE 8000

# Start the application
CMD ["node", "server.js"]
