# Base image docs:
# https://github.com/nodejs/docker-node/blob/main/README.md#how-to-use-this-image
# Best practices:
# https://github.com/nodejs/docker-node/blob/main/docs/BestPractices.md

ARG NODE_ENV=production

FROM elilillyco-lilly-docker.jfrog.io/node:16-alpine as builder

ARG NODE_ENV
ENV NODE_ENV=$NODE_ENV

RUN \
  mkdir /home/node/app && \
  mkdir /home/node/app/backend && \
  chown -R node:node /home/node/app
USER node

WORKDIR /home/node/app/backend

# Copy package files (this helps with layer caching)
COPY --chown=node backend/.npmrc backend/package.json backend/package-lock.json ./
# Install dependencies including devDependencies
RUN npm install --production=false

# Copy source files and build TypeScript
COPY --chown=node backend/tsconfig.json ./
COPY --chown=node backend/src src
RUN npm run build


FROM elilillyco-lilly-docker.jfrog.io/node:16-alpine

ARG NODE_ENV
ENV NODE_ENV=$NODE_ENV

ENV PORT=3000
EXPOSE 3000

RUN \
  mkdir /home/node/app && \
  mkdir /home/node/app/backend && \
  chown -R node:node /home/node/app
USER node

WORKDIR /home/node/app/backend

COPY --chown=node backend/.npmrc backend/package.json backend/package-lock.json ./
# Install only production dependencies
RUN npm install

COPY --chown=node backend/knexfile.prod.js ./knexfile.js
COPY --chown=node --from=builder /home/node/app/backend/dist dist

CMD node dist/app.js
