#!/usr/bin/env bash
#
# Helper to make requests to cirr-forcedx-services.
#
# Requires httpie to be installed

if [[ $# -lt 2 ]]; then
  echo "usage: ./scripts/client.sh METHOD ENDPOINT [ARGS...]"
  exit 1;
fi

method=$1
shift
endpoint=$1
shift

http \
  --verify=no \
   "${method}" \
  "${FORCEDX_SERVICES_BASE_URL}${endpoint}" \
  "Authorization: Bearer ${FORCEDX_SERVICES_ACCESS_TOKEN}" \
  "$@"
