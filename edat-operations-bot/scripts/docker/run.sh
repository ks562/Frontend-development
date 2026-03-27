#!/bin/sh
#
# Run app locally in Docker
#
# This requires the Docker images to be built:
# ./scripts/docker/build.sh
#
# This script must be run from the repository root:
# ./scripts/docker/run.sh

name=edat-operations-bot-dev
tag=latest

exec docker run -it --init --rm \
  --name ${name} \
  -p 127.0.0.1:3000:3000 \
  -e NODE_ENV \
  -e LOG_LEVEL \
  -e AZURE_AD_CLIENT_ID \
  -e AZURE_AD_CLIENT_SECRET \
  -e AZURE_AD_SCOPES \
  -e AZURE_AD_TENANT \
  -e 'DATABASE_URL=postgres://postgres:postgres@host.docker.internal/postgres' \
  -e SERVICE_NOW_USERNAME \
  -e SERVICE_NOW_PASSWORD \
  -e SERVICE_NOW_CLIENT_ID \
  -e SERVICE_NOW_CLIENT_SECRET \
  -e SLACK_APP_ID \
  -e SLACK_CLIENT_ID \
  -e SLACK_CLIENT_SECRET \
  -e SLACK_SIGNING_SECRET \
  "${name}:${tag}" "$@"
