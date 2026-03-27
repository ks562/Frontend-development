#!/bin/sh
#
# This must be run from the repository root
# ./scripts/docker/build.sh

docker build . -t edat-operations-bot
docker build . -f scripts/docker/dev.Dockerfile -t edat-operations-bot-dev
