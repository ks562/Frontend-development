#!/bin/sh
#
# This runs the "post_build" phase of the post-deploy build.
# To run outside CodeBuild, set the following variables before running:
#
# STACK_NAME
#     The name of your deployed CloudFormation stack

set -e

echo "=== Starting post_build - $(date)"
STARTING_DIR=$PWD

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
  aws cloudformation describe-stacks --stack-name "${STACK_NAME}" \
  | jq --arg subnets "$SUBNETS" '.Stacks[0].Parameters[] | select(.ParameterKey == $subnets) | .ParameterValue | split(",")'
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

echo "==  Uploading frontend files to S3"

# Synchronize frontend files with S3 bucket
bucket_path="s3://${FRONTEND_BUCKET}"
list_of_synced_files="files_synced.txt"
aws s3 sync frontend/build "${bucket_path}" --delete --sse AES256 > ${list_of_synced_files}

# Invalidate updated files in CloudFront
while read file; do
  file_list="$file_list ${file##*$bucket_path}"
done < ${list_of_synced_files}
if [ -n "$file_list" ]; then
  aws cloudfront create-invalidation --distribution-id "${CLOUD_FRONT_ID}" --paths ${file_list}
fi

cd "$STARTING_DIR"
unset STARTING_DIR
echo "=== Completed post_build - $(date)"
