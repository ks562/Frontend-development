#!/usr/bin/env bash
#
# Deploy Salesforce app code.

set -euo pipefail

DEPLOY_ENVIRONMENT="${DEPLOY_ENVIRONMENT:?environment variable must be set}"
SALESFORCE_LOGIN_URL="${SALESFORCE_LOGIN_URL:-https://login.salesforce.com}"
SALESFORCE_USERNAME="${SALESFORCE_USERNAME:?environment variable must be set}"
SALESFORCE_CLIENT_ID="${SALESFORCE_CLIENT_ID:?environment variable must be set}"
SALESFORCE_KEY="${SALESFORCE_KEY:?environment variable must be set}"
FORCE_APP_SRC_PATH="${FORCE_APP_SRC_PATH:-force-app/main/default}"
SFDX_TEMP_PROJECT_NAME=SFDXTempProject

src_dir=AppSource
mkdir ${src_dir}

echo "=== Build information"
echo "Deployment ID: ${DEPLOYMENT_ID}"
echo "Deployment Environment: ${DEPLOY_ENVIRONMENT}"
echo "Github Repository: ${GITHUB_REPOSITORY}"

# Print out the version number of the ForceDX CLI. This can be helpful
# for debugging deployment issues.
echo "=== Salesforce ForceDX CLI Version"
sfdx version

echo "=== Downloading app code..."
aws s3 cp "${APP_CODE_URL}" - | tar -xz --directory "${src_dir}"

if [ ! -d "${src_dir}/src" ]; then
  echo "=== Converting source code to metadata format"
  echo "WARNING: Please convert your repo to the metadata format using \`sfdx force:source:convert\` so it doesn't need to be done during deployment."
  sfdx force:project:create -n "${SFDX_TEMP_PROJECT_NAME}"
  sfdx force:source:convert -r "${src_dir}/${FORCE_APP_SRC_PATH}" -d "${SFDX_TEMP_PROJECT_NAME}/src"
  src_dir="${SFDX_TEMP_PROJECT_NAME}"
fi

echo "=== Authenticating with Salesforce"
(umask 177; printf "%s" "${SALESFORCE_KEY}" > /tmp/key.pem)
sfdx auth:jwt:grant \
  --username "${SALESFORCE_USERNAME}@${DEPLOY_ENVIRONMENT}" \
  --jwtkeyfile /tmp/key.pem \
  --clientid "${SALESFORCE_CLIENT_ID}" \
  --instanceurl "${SALESFORCE_LOGIN_URL}"

echo "=== Deploying App Code to Salesforce"

set +e
test_flags=()
test_classes=$(find-apex-tests "${src_dir}")
status=$?
if [[ "${status}" -eq 0 ]]; then
  # Test classes were found
  test_flags+=( "--testlevel" "RunSpecifiedTests" "--runtests" "${test_classes}" )
elif [[ "${status}" -eq 3 ]]; then
  # There are no test classes because this app has no Apex classes
  test_flags=()
else
  # status 4: Apex classes exist, but there are no test classes
  # status *: Another error occurred
  echo "[ERROR] Fatal error occurred when searching for test classes"
  exit 1;
fi
set -e

echo $?
sfdx force:mdapi:deploy \
  --verbose \
  --targetusername "${SALESFORCE_USERNAME}@${DEPLOY_ENVIRONMENT}" \
  "${test_flags[@]}" \
  --wait "-1" \
  --deploydir "${src_dir}/src"

echo "=== Deployment Complete"
