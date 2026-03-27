#!/bin/sh
#
# Run app locally in Docker
#
# This requires the Docker images to be built:
# ./scripts/docker/build.sh
#
# This script must be run from the repository root:
# ./scripts/docker/run.sh

name=cirr-forcedx-services-dev
tag=latest

exec docker run -it --init --rm \
  --name ${name} \
  -p 127.0.0.1:3000:3000 \
  -e NODE_ENV \
  -e LOG_LEVEL \
  -e COOKIE_SECRET \
  -e AZURE_AD_AUDIENCE \
  -e AZURE_AD_CLIENT_ID \
  -e AZURE_AD_CLIENT_SECRET \
  -e AZURE_AD_SCOPES \
  -e AZURE_AD_TENANT \
  -e 'DATABASE_URL=postgres://postgres:postgres@host.docker.internal/postgres' \
  -e GITHUB_ORG \
  -e GITHUB_TOKEN \
  -e GITHUB_WEBHOOK_SECRET \
  -e GITHUB_ACTIONS_WORKFLOW_PATH \
  "${name}:${tag}" "$@"
