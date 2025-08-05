# Step 1: Build the React app
FROM node:22.13.0 AS build

# Set the working directory
WORKDIR /app

# Install a specific version of npm
RUN npm install -g npm@10.9.2

# Copy package.json and package-lock.json
COPY package*.json ./

# Copy .npmrc for private registry access
COPY .npmrc ./

# Clean npm cache and install dependencies
RUN npm cache clean --force && npm install --legacy-peer-deps

# Copy the rest of the application code
COPY . .

# Build the app
RUN npm run build

# Step 2: Set up the production environment
FROM node:22.13.0

# Set the working directory
WORKDIR /app

# Copy package.json and package-lock.json
COPY package*.json ./

# Copy .npmrc for private registry access
COPY .npmrc ./

COPY .env ./

# Copy the build output from the previous stage
COPY --from=build /app/build ./build

# Copy the public directory if needed
COPY --from=build /app/public ./public

# Copy src directory if needed for npm start
COPY --from=build /app/src ./src

# Install dependencies including dev dependencies (needed for start script)
RUN npm cache clean --force && npm install --legacy-peer-deps

# Expose port 3000
EXPOSE 3000

# Start the application with npm start
CMD ["npm", "start"]
