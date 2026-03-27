#!/bin/sh
#
# This must be run from the repository root
# ./scripts/docker/build.sh

docker build . -t cirr-forcedx-services
docker build . -f scripts/docker/dev.Dockerfile -t cirr-forcedx-services-dev
