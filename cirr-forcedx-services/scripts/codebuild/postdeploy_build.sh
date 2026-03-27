#!/bin/sh
#
# This runs the "build" phase of the build.
#
# To run outside CodeBuild, set the following variables before running:
#
# ACCOUNT_ID
#     Set this to your AWS account ID
# AWS_REGION
#     Set this to your desired AWS region
# CODEBUILD_SRC_DIR
#     Set this to your project's root directory.
# APP_DEPLOYER_ECR_REPOSITORY_NAME
#     Set this to the name of your AWS ECR repository name for the app deployer
# IMAGE_TAG
#     Set this to your desired Docker image tag (the current date and time are used in CodeBuild)

set -e

echo "=== Starting build - $(date)"
STARTING_DIR=$PWD

echo "==  App Deployer Docker build"
set -x
docker build -t "${APP_DEPLOYER_ECR_REPOSITORY_NAME}:${IMAGE_TAG}" sfdx-deploy
docker tag "${APP_DEPLOYER_ECR_REPOSITORY_NAME}:${IMAGE_TAG}" "${ACCOUNT_ID}.dkr.ecr.${AWS_REGION}.amazonaws.com/${APP_DEPLOYER_ECR_REPOSITORY_NAME}:${IMAGE_TAG}"
set +x

cd "$STARTING_DIR"
unset STARTING_DIR
echo "=== Completed build - $(date)"
