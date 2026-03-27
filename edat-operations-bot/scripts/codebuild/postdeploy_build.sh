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

set -e

echo "=== Starting build - $(date)"
STARTING_DIR=$PWD

echo "==  Build Frontend"
cd frontend
npm install
npm run build
cd ..

cd "$STARTING_DIR"
unset STARTING_DIR
echo "=== Completed build - $(date)"
