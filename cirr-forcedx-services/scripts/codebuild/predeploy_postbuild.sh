#!/bin/sh
#
# This runs the "post_build" phase of the build.
#
# To run outside CodeBuild, set the following variables before running:
#
# ACCOUNT_ID
#     Set this to your AWS account ID
# AWS_REGION
#     Set this to your desired AWS region
# CODEBUILD_SRC_DIR
#     Set this to your project's root directory.
# IMAGE_TAG
#     Set this to your desired Docker image tag to push
#
# Be sure you are logged in to AWS, as this script runs an AWS CLI command.

set -e

echo "=== Starting post_build - $(date)"
STARTING_DIR=$PWD

echo "==  Pushing Docker image to ECR"
docker push "${ACCOUNT_ID}.dkr.ecr.${AWS_REGION}.amazonaws.com/${ECR_REPOSITORY_NAME}:${IMAGE_TAG}"

cd "$STARTING_DIR"
unset STARTING_DIR
echo "=== Completed post_build - $(date)"
