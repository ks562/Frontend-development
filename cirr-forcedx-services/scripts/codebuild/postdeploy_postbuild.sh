#!/bin/sh
#
# This runs the "post_build" phase of the post-deploy build.
# To run outside CodeBuild, set the following variables before running:
#
# STACK_NAME
#     The name of your deployed CloudFormation stack
# APP_DEPLOYER_ECR_REPOSITORY_NAME
#     Set this to the name of your AWS ECR repository name for the app deployer
# IMAGE_TAG
#     Set this to your desired Docker image tag (the current date and time are used in CodeBuild)

set -e

echo "=== Starting post_build - $(date)"
STARTING_DIR=$PWD

echo "==  Pushing App Deployer Docker image to ECR"
docker push "${ACCOUNT_ID}.dkr.ecr.${AWS_REGION}.amazonaws.com/${APP_DEPLOYER_ECR_REPOSITORY_NAME}:${IMAGE_TAG}"

echo "==  Launching database schema migration task"

TASK_DEFINITION=DbSchemaMigrationTaskDefinition
SECURITY_GROUPS='["WebServiceSecurityGroup"]'
SUBNETS='PrivateSubnets'

# Make sure `aws` commands output JSON
export AWS_DEFAULT_OUTPUT=json

stack_resources=$(
  aws cloudformation describe-stack-resources --stack-name "${STACK_NAME}" \
  | jq '.StackResources | map({key: .LogicalResourceId, value: .PhysicalResourceId}) | from_entries'
)

task_definition_arn=$(echo "${stack_resources}" | jq --arg task "${TASK_DEFINITION}" -r '.[$task]')
cluster_arn=$(echo "${stack_resources}" | jq -r ".Cluster")

subnet_ids=$(
  aws cloudformation --no-paginate list-exports \
  | jq --arg subnets "$SUBNETS" '.Exports[] | select(.Name == $subnets) | .Value | split(",")'
)
security_group_arns=$(
  echo "${stack_resources}" \
    | jq \
      --argjson securityGroups "${SECURITY_GROUPS}" \
      '[getpath($securityGroups[] | [.])]' \
)
network_configuration=$(
  jq \
    --null-input \
    --compact-output \
    --argjson subnets "${subnet_ids}" \
    --argjson securityGroups "${security_group_arns}" \
    '{awsvpcConfiguration: {$subnets, $securityGroups, assignPublicIp: "DISABLED"}}'
)

aws ecs run-task \
  --cluster "${cluster_arn}" \
  --count 1 \
  --launch-type FARGATE \
  --network-configuration "${network_configuration}" \
  --task-definition "${task_definition_arn}"

cd "$STARTING_DIR"
unset STARTING_DIR
echo "=== Completed post_build - $(date)"
