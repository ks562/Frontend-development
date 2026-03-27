# Build the main Dockerfile first
# docker build . -t cirr-forcedx-services

FROM edat-operations-bot:latest

ENV NODE_ENV=development

COPY --chown=node ./.private/*.pem /home/node/app/.private/

RUN npm install
