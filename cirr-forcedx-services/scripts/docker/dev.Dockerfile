# Build the main Dockerfile first
# docker build . -t cirr-forcedx-services

FROM cirr-forcedx-services:latest

ENV NODE_ENV=development

COPY --chown=node ./.private/*.pem .private/

RUN npm install
