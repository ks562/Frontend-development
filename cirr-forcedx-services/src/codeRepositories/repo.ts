/* eslint-disable class-methods-use-this */

import { CodeRepositoryModel } from './models';
import { CodeRepository, CodeRepositoryCreateRequest, CodeRepositoryRepo } from './types';
import { ApplicationModel } from '../db';
import { DeploymentSummary } from '../deployments/types';
import { DeploymentModel } from '../deployments/models';
import { EnvironmentModel } from '../environments/models';
import { UserSafeError } from '../helpers/errors';
import { WorkflowExecution } from '../workflowChecker/types';
import { WorkflowExecutionModel } from '../workflowChecker/models';

export default class CodeRepositoryDbRepo implements CodeRepositoryRepo {
  async create(req: CodeRepositoryCreateRequest): Promise<CodeRepository | null> {
    const applicationRow = await ApplicationModel.findOne({
      where: {
        name: req.appPrefix,
      },
    });
    if (!applicationRow) {
      return null;
    }

    try {
      const row = await CodeRepositoryModel.create({
        name: req.name,
        applicationId: applicationRow.id,
      });
      return {
        id: row.id,
        name: row.name,
        appPrefix: applicationRow.name,
      };
    } catch (err) {
      if (err.name === 'SequelizeUniqueConstraintError') {
        throw new UserSafeError('Repository is already registered', 400);
      }
      throw err;
    }
  }

  async retrieveAll(): Promise<CodeRepository[]> {
    const rows = await CodeRepositoryModel.findAll({
      include: {
        model: ApplicationModel,
        as: 'application',
      },
      order: [['name', 'ASC']],
    });
    return rows.map((row) => ({
      id: row.id,
      name: row.name,
      appPrefix: row.application?.name || '',
    }));
  }

  async retrieve(name: string): Promise<CodeRepository | null> {
    const row = await CodeRepositoryModel.findOne({
      where: { name },
      include: {
        model: ApplicationModel,
        as: 'application',
      },
    });
    if (!row) {
      return null;
    }
    return {
      id: row.id,
      name: row.name,
      appPrefix: row.application?.name || '',
    };
  }

  async delete(name: string): Promise<void> {
    await CodeRepositoryModel.destroy({
      where: { name },
    });
  }

  async getAppPrefixes(): Promise<string[]> {
    const rows = await ApplicationModel.findAll({
      order: [['name', 'ASC']],
    });
    if (!rows) {
      return [];
    }
    return rows.map((row) => row.name);
  }

  async getDeployments(name: string): Promise<DeploymentSummary[] | null> {
    const row = await CodeRepositoryModel.findOne({
      where: { name },
      include: {
        model: DeploymentModel,
        as: 'deployments',
        include: [
          {
            model: EnvironmentModel,
            as: 'environment',
          },
        ],
      },
      order: [['deployments', 'createdAt', 'DESC']],
    });
    if (!row) {
      return null;
    }
    const deploymentRows = row.deployments ?? [];
    return deploymentRows.map((deploymentRow) => ({
      id: deploymentRow.id,
      repository: row.name,
      state: deploymentRow.state,
      environment: {
        id: deploymentRow.environment?.id ?? 0,
        name: deploymentRow.environment?.name ?? '',
        isApprovalRequired: deploymentRow.environment?.isApprovalRequired ?? true,
        loginUrl: deploymentRow.environment?.loginUrl ?? '',
      },
      changeRequestId: deploymentRow.changeRequestId,
      workflowRunId: deploymentRow.workflowRunId,
      createdAt: deploymentRow.createdAt,
      updatedAt: deploymentRow.updatedAt,
    }));
  }

  async getWorkflowExecutions(name: string): Promise<WorkflowExecution[] | null> {
    const row = await CodeRepositoryModel.findOne({
      where: { name },
      include: {
        model: WorkflowExecutionModel,
        as: 'workflowExecutions',
      },
      order: [['workflowExecutions', 'createdAt', 'DESC']],
    });
    if (!row) {
      return null;
    }
    return row.workflowExecutions ?? [];
  }
}
