import { AppDeployer, DeploymentSummary, DeploymentRepo, DeploymentState } from './types';

export default class DummyAppDeployer implements AppDeployer {
  private readonly repo: DeploymentRepo;

  constructor(repo: DeploymentRepo) {
    this.repo = repo;
  }

  async launchDeployment(deployment: DeploymentSummary): Promise<void> {
    const lines = Math.floor(Math.random() * 11) + 10;
    let currentLine = 1;

    await this.repo.addLogs(deployment.id, {
      content: [
        `Repository: ${deployment.repository}`,
        `Deploy Environment: ${deployment.environment.name}`,
        `ServiceNow Change Request: ${deployment.changeRequestId}`,
      ].join('\n'),
      timestamp: new Date(Date.now()),
    });

    const run = async () => {
      if (currentLine >= lines) {
        await this.repo.updateState(deployment.id, DeploymentState.succeeded);
        return;
      }

      await this.repo.updateState(deployment.id, DeploymentState.running);
      await this.repo.addLogs(deployment.id, {
        content: `Line ${currentLine}/${lines - 1}`,
        timestamp: new Date(Date.now()),
      });
      currentLine += 1;

      const waitTime = (Math.floor(Math.random() * 6) + 1) * 1000;
      setTimeout(run, waitTime);
    };

    const startWait = (Math.floor(Math.random() * 5) + 1) * 1000;
    setTimeout(run, startWait);
  }
}
