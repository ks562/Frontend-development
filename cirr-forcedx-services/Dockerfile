# Base image docs:
# https://github.com/nodejs/docker-node/blob/main/README.md#how-to-use-this-image
# Best practices:
# https://github.com/nodejs/docker-node/blob/main/docs/BestPractices.md

ARG NODE_ENV=production

FROM elilillyco-lilly-docker.jfrog.io/node:16-alpine as builder

ARG NODE_ENV
ENV NODE_ENV=$NODE_ENV

WORKDIR /home/node/app
RUN chown node:node /home/node/app
USER node

# Copy package files (this helps with layer caching)
COPY --chown=node .npmrc package.json package-lock.json ./
# Install dependencies including devDependencies
RUN npm install --production=false

# Copy source files and build TypeScript
COPY --chown=node tsconfig.json ./
COPY --chown=node types types
COPY --chown=node src src
RUN npm run build


FROM elilillyco-lilly-docker.jfrog.io/node:16-alpine

ARG NODE_ENV
ENV NODE_ENV=$NODE_ENV

ENV PORT=3000
EXPOSE 3000

WORKDIR /home/node/app
RUN chown node:node /home/node/app
USER node

COPY --chown=node .npmrc package.json package-lock.json ./
# Install only production dependencies
RUN npm install

COPY --chown=node .sequelizerc sequelize.json ./
COPY --chown=node --from=builder /home/node/app/dist dist
COPY --chown=node views views

CMD node dist/app.js
