/* eslint-disable class-methods-use-this */

import { Op, Sequelize } from 'sequelize';

import { DeploymentModel, DeploymentLogChunkModel } from './models';
import { CodeRepositoryModel } from '../codeRepositories/models';
import { EnvironmentModel } from '../environments/models';
import { UserSafeError } from '../helpers/errors';

import {
  Deployment,
  DeploymentCreateRequest,
  DeploymentRepo,
  DeploymentState,
  DeploymentSummary,
  LogChunk,
} from './types';

export default class DeploymentDbRepo implements DeploymentRepo {
  private readonly db: Sequelize;

  constructor(sequelize: Sequelize) {
    this.db = sequelize;
  }

  async create(input: DeploymentCreateRequest): Promise<DeploymentSummary> {
    const codeRepoRow = await CodeRepositoryModel.findOne({
      where: {
        name: input.repository,
      },
    });
    if (!codeRepoRow) {
      throw new UserSafeError(
        `Could not find repository "${input.repository}". Have you registered it?`,
        404
      );
    }

    const environmentRow = await EnvironmentModel.findOne({
      where: {
        name: input.environment,
      },
    });
    if (!environmentRow) {
      throw new UserSafeError(`Could not find environment "${input.environment}".`, 404);
    }

    const deploymentRow = await DeploymentModel.create({
      state: DeploymentState.created,
      codeRepositoryId: codeRepoRow.id,
      environmentId: environmentRow.id,
      changeRequestId: input.changeRequestId,
      workflowRunId: input.workflowRunId,
    });

    return {
      id: deploymentRow.id,
      repository: codeRepoRow.name,
      state: deploymentRow.state,
      environment: {
        id: environmentRow.id,
        name: environmentRow.name,
        isApprovalRequired: environmentRow.isApprovalRequired,
        loginUrl: environmentRow.loginUrl,
      },
      changeRequestId: deploymentRow.changeRequestId,
      workflowRunId: deploymentRow.workflowRunId,
      createdAt: deploymentRow.createdAt,
      updatedAt: deploymentRow.updatedAt,
    };
  }

  async retrieveAll(): Promise<DeploymentSummary[]> {
    const rows = await DeploymentModel.findAll({
      include: [
        {
          model: CodeRepositoryModel,
          as: 'codeRepository',
        },
        {
          model: EnvironmentModel,
          as: 'environment',
        },
      ],
    });
    return rows.map((row) => ({
      id: row.id,
      repository: row.codeRepository?.name ?? '',
      state: row.state,
      environment: {
        id: row.environment?.id ?? 0,
        name: row.environment?.name ?? '',
        isApprovalRequired: row.environment?.isApprovalRequired ?? true,
        loginUrl: row.environment?.loginUrl ?? '',
      },
      changeRequestId: row.changeRequestId,
      workflowRunId: row.workflowRunId,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    }));
  }

  async retrieve(id: number): Promise<DeploymentSummary | null> {
    const row = await DeploymentModel.findOne({
      where: { id },
      include: [
        {
          model: CodeRepositoryModel,
          as: 'codeRepository',
        },
        {
          model: EnvironmentModel,
          as: 'environment',
        },
      ],
    });
    if (!row) {
      return null;
    }
    return {
      id: row.id,
      repository: row.codeRepository?.name ?? '',
      state: row.state,
      environment: {
        id: row.environment?.id ?? 0,
        name: row.environment?.name ?? '',
        isApprovalRequired: row.environment?.isApprovalRequired ?? true,
        loginUrl: row.environment?.loginUrl ?? '',
      },
      changeRequestId: row.changeRequestId,
      workflowRunId: row.workflowRunId,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  }

  async retrieveWithLogs(id: number, after: Date): Promise<Deployment | null> {
    const row = await DeploymentModel.findOne({
      where: { id },
      include: [
        {
          model: CodeRepositoryModel,
          as: 'codeRepository',
        },
        {
          model: EnvironmentModel,
          as: 'environment',
        },
        {
          model: DeploymentLogChunkModel,
          as: 'logs',
          required: false,
          where: {
            timestamp: { [Op.gt]: after },
          },
        },
      ],
      order: [['logs', 'timestamp', 'ASC']],
    });
    if (!row) {
      return null;
    }
    const logRows = row.logs ?? [];
    return {
      id: row.id,
      repository: row.codeRepository?.name ?? '',
      state: row.state,
      environment: {
        id: row.environment?.id ?? 0,
        name: row.environment?.name ?? '',
        isApprovalRequired: row.environment?.isApprovalRequired ?? true,
        loginUrl: row.environment?.loginUrl ?? '',
      },
      changeRequestId: row.changeRequestId,
      workflowRunId: row.workflowRunId,
      logs: logRows.map((chunk) => ({
        content: chunk.content,
        timestamp: chunk.timestamp,
      })),
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  }

  async updateState(
    id: number,
    state: DeploymentState,
    current: DeploymentState | undefined = undefined
  ): Promise<boolean> {
    const t = await this.db.transaction();
    try {
      const deployment = await DeploymentModel.findOne({ where: { id } });
      if (!deployment) {
        throw new UserSafeError(`Could not find deployment "${id}"`, 404);
      }
      if (current && deployment.state !== current) {
        await t.commit();
        return false;
      }
      await DeploymentModel.update({ state }, { where: { id } });
      await t.commit();
      return true;
    } catch (err) {
      await t.rollback();
      throw err;
    }
  }

  async addLogs(id: number, chunk: LogChunk): Promise<void> {
    await DeploymentLogChunkModel.create({
      timestamp: chunk.timestamp,
      content: chunk.content,
      deploymentId: id,
    });
  }

  async delete(id: number): Promise<void> {
    await DeploymentModel.destroy({
      where: { id },
    });
  }
}
