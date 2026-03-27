#!/bin/sh
#
# Run Postgres locally in Docker
#
# Prerequisites:
# 1. Create volume for Postgres data:
#    `docker volume create cirr-forcedx-services-postgres-data`
#
# Clean up:
# - `-it --rm` causes the container to be stoped and removed at the
#   end of the interactive session.
# - Remove Postgres data volume using `docker volume rm cirr-forcedx-services-postgres-data`

name=cirr-forcedx-services-postgres
volume=${name}-data

exec docker run -it --rm \
  --name "${name}" \
  -e POSTGRES_PASSWORD=postgres \
  -v "${volume}:/var/lib/postgresql/data" \
  -p 127.0.0.1:5432:5432 \
  postgres
