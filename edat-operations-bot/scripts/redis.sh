#!/bin/sh
#
# Run Redis locally in Docker

name=edat-operations-bot-redis

exec docker run -it --rm \
  --name "${name}" \
  -p 127.0.0.1:6379:6379 \
  redis
