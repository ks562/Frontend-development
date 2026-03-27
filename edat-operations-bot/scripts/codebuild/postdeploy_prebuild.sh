#!/bin/sh
#
# This runs the "pre_build" phase of the post-deploy build.
#
# To run outside CodeBuild, set the following variables before running:
#
# ACCOUNT_ID
#     Set this to your AWS account ID
# AWS_REGION
#     Set this to your desired AWS region
# STACK_NAME
#     The name of your deployed CloudFormation stack
# STACK_OUTPUTS_FILE
#     Where to store CloudFormation stack outputs JSON

set -e

echo "=== Starting pre_build - $(date)"
STARTING_DIR=$PWD

# The following code can be used to extract information from the
# CloudFormation stack that was deployed:
aws cloudformation describe-stacks --stack-name "${STACK_NAME}" --output json | jq '[.Stacks[0].Outputs[] | {key: .OutputKey, value: .OutputValue}] | from_entries' > "${STACK_OUTPUTS_FILE}"
export REACT_APP_API_BASE_URL="https://$(jq -r '.ApiDomainName' ${STACK_OUTPUTS_FILE})"
# export CLUSTER_NAME=$(jq -r '.ClusterName' ${STACK_OUTPUTS_FILE})
# export SERVICE_NAME=$(jq -r '.ServiceName' ${STACK_OUTPUTS_FILE})
export FRONTEND_BUCKET=$(jq -r '.FrontendBucket' ${STACK_OUTPUTS_FILE})
export CLOUD_FRONT_ID=$(jq -r '.CloudFrontId' ${STACK_OUTPUTS_FILE})

cd "$STARTING_DIR"
unset STARTING_DIR
echo "=== Completed pre_build - $(date)"
