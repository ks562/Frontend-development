#!/usr/bin/env bash
#
# This script wraps the Salesforce app code deployment script with a
# command that uploads the logs to cirr-forcedx-services.

set -euo pipefail
# set +x

log-wrapper -- deploy
