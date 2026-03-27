#!/bin/sh
#
# This runs the "pre_build" phase of the build.
#
# To run outside CodeBuild, set the following variables before running:
#
# ACCOUNT_ID
#     Set this to your AWS account ID
# AWS_REGION
#     Set this to your desired AWS region
# CODEBUILD_SRC_DIR
#     Set this to your project's root directory.
#
# Be sure you are logged in to AWS, as this script runs an AWS CLI command.

set -e

echo "=== Starting pre_build - $(date)"
STARTING_DIR=$PWD

echo "==  Logging into AWS ECR"
aws ecr get-login-password --region "$AWS_REGION" | docker login --username AWS --password-stdin "${ACCOUNT_ID}.dkr.ecr.${AWS_REGION}.amazonaws.com"

cd "$STARTING_DIR"
unset STARTING_DIR
echo "=== Completed pre_build - $(date)"
