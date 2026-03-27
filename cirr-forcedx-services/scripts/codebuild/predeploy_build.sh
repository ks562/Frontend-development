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
# CODEBUILD_SRC_DIR_LintRules
#     Set this to the cfn-lint-rules subdirectory in a local git clone of
#     https://github.com/EliLillyCo/CIRR_CloudFormationLintRules
# ECR_REPOSITORY_NAME
#     Set this to the name of your AWS ECR repository name
# IMAGE_TAG
#     Set this to your desired Docker image tag (the current date and time are used in CodeBuild)
# NODE_ENV
#     Set this to your Node.js environment, usually "production"
# TEMPLATE_PATH
#     Set this to the path to the template.yml file at the root of your project.

set -e

echo "=== Starting build - $(date)"
STARTING_DIR=$PWD

# This is done in Github Actions instead
# echo "==  Node.js build"
# set -x
# npm run build
# npm run lint
# npm test
# set +x

echo "==  Docker build"
set -x
docker build -t "${ECR_REPOSITORY_NAME}:${IMAGE_TAG}" --build-arg "NODE_ENV=${NODE_ENV}" .
docker tag "${ECR_REPOSITORY_NAME}:${IMAGE_TAG}" "${ACCOUNT_ID}.dkr.ecr.${AWS_REGION}.amazonaws.com/${ECR_REPOSITORY_NAME}:${IMAGE_TAG}"
set +x

echo "==  CloudFormation transform and lint"
set -x
sed "s/IMAGE_TAG_PLACEHOLDER/\"${IMAGE_TAG}\"/g" "${TEMPLATE_PATH}" > "/tmp/${TEMPLATE_PATH}" && mv "/tmp/${TEMPLATE_PATH}" "${TEMPLATE_PATH}"
cfn-lint --version
# https://github.com/aws-cloudformation/cfn-python-lint/issues/1265#issuecomment-568525313
# shellcheck disable=SC2154
cfn-lint --ignore-checks W3011 --append-rules "$CODEBUILD_SRC_DIR_LintRules" --region us-east-2 --template "${TEMPLATE_PATH}"
set +x

cd "$STARTING_DIR"
unset STARTING_DIR
echo "=== Completed build - $(date)"
