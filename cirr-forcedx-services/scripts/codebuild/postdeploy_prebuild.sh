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
# export CLUSTER_NAME=$(jq -r '.ClusterName' ${STACK_OUTPUTS_FILE})
# export SERVICE_NAME=$(jq -r '.ServiceName' ${STACK_OUTPUTS_FILE})
IMAGE_TAG=$(jq -r '.ImageTag' "${STACK_OUTPUTS_FILE}")
export IMAGE_TAG
APP_DEPLOYER_ECR_REPOSITORY_NAME=$(jq -r '.AppDeployerECR' "${STACK_OUTPUTS_FILE}")
export APP_DEPLOYER_ECR_REPOSITORY_NAME

echo "==  Logging into AWS ECR"
aws ecr get-login-password --region "$AWS_REGION" | docker login --username AWS --password-stdin "${ACCOUNT_ID}.dkr.ecr.${AWS_REGION}.amazonaws.com"

cd "$STARTING_DIR"
unset STARTING_DIR
echo "=== Completed pre_build - $(date)"
