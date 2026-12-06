FROM node:24-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
EXPOSE 8080
EXPOSE 9229
CMD ["npx", "nodemon", "-L", "--inspect=0.0.0.0", "src/server.js"]
