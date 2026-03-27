import { ECSClient, RunTaskCommand } from '@aws-sdk/client-ecs';

import { AppDeployer, DeploymentSummary } from './types';
import { EnvironmentWithCredentials } from '../environments/types';
import { UserSafeError } from '../helpers/errors';
import { rootLogger } from '../helpers/logger';

const logger = rootLogger.child({ module: 'EcsAppDeployer' });

interface EcsOptions {
  clusterArn: string;
  taskDefinitionArn: string;
  securityGroups: string[];
  subnets: string[];
}

export default class EcsAppDeployer implements AppDeployer {
  private readonly serviceName: string;
  private readonly appCodeBucket: string;
  private readonly clusterArn: string;
  private readonly taskDefinitionArn: string;
  private readonly securityGroups: string[];
  private readonly subnets: string[];
  private readonly ecs: ECSClient;

  constructor(serviceName: string, appCodeBucket: string, ecsOptions: EcsOptions) {
    this.serviceName = serviceName;
    this.appCodeBucket = appCodeBucket;
    this.clusterArn = ecsOptions.clusterArn;
    this.taskDefinitionArn = ecsOptions.taskDefinitionArn;
    this.securityGroups = ecsOptions.securityGroups;
    this.subnets = ecsOptions.subnets;
    this.ecs = new ECSClient({});
  }

  private async launchFargateTask(environmentVariables: Record<string, string>): Promise<void> {
    const res = await this.ecs.send(
      new RunTaskCommand({
        cluster: this.clusterArn,
        count: 1,
        launchType: 'FARGATE',
        networkConfiguration: {
          awsvpcConfiguration: {
            subnets: this.subnets,
            securityGroups: this.securityGroups,
            assignPublicIp: 'DISABLED',
          },
        },
        overrides: {
          containerOverrides: [
            {
              name: `${this.serviceName}-App-Deployer`,
              environment: Object.entries(environmentVariables).map(([name, value]) => ({
                name,
                value,
              })),
            },
          ],
        },
        propagateTags: 'TASK_DEFINITION',
        taskDefinition: this.taskDefinitionArn,
      })
    );
    if (Array.isArray(res.failures) && res.failures.length > 0) {
      res.failures.forEach((failure) => {
        logger.error('Failed to launch app deployer ECS task', {
          ...failure,
          deploymentId: environmentVariables.DEPLOYMENT_ID,
        });
      });
      throw new UserSafeError('Failed to launch app deployer task', 500);
    }
    if (Array.isArray(res.tasks)) {
      res.tasks.forEach((task) => {
        logger.info('Launched app deployer ECS task', {
          taskArn: task.taskArn,
          deploymentId: environmentVariables.DEPLOYMENT_ID,
        });
      });
    }
  }

  async launchDeployment(
    deployment: DeploymentSummary,
    environment: EnvironmentWithCredentials
  ): Promise<void> {
    const { id, repository, workflowRunId } = deployment;
    await this.launchFargateTask({
      APP_CODE_URL: `s3://${this.appCodeBucket}/${repository}/${workflowRunId}.tar.gz`,
      DEPLOYMENT_ID: id.toString(),
      DEPLOY_ENVIRONMENT: environment.name,
      GITHUB_REPOSITORY: repository,
      SALESFORCE_LOGIN_URL: environment.loginUrl,
      SALESFORCE_USERNAME: environment.credentials.username,
      SALESFORCE_CLIENT_ID: environment.credentials.clientId,
      SALESFORCE_CERT: environment.credentials.certificate,
      SALESFORCE_KEY: environment.credentials.key,
    });
  }
}
