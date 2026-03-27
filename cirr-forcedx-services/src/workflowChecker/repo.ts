/* eslint-disable class-methods-use-this */

import { ApprovedWorkflowModel, WorkflowExecutionModel } from './models';
import {
  ApprovedWorkflow,
  ApprovedWorkflowCreateRequest,
  WorkflowCheckerRepo,
  WorkflowExecution,
  WorkflowExecutionCreateRequest,
} from './types';
import { UserSafeError } from '../helpers/errors';

export default class WorkflowCheckerDbRepo implements WorkflowCheckerRepo {
  async createApprovedWorkflow(req: ApprovedWorkflowCreateRequest): Promise<ApprovedWorkflow> {
    try {
      const row = await ApprovedWorkflowModel.create({
        ...req,
        githubUrl: req.githubUrl ?? null,
      });
      return {
        id: row.id,
        sha256: row.sha256,
        githubUrl: row.githubUrl,
        approvedBy: row.approvedBy,
        description: row.description,
      };
    } catch (err) {
      if (err.name === 'SequelizeUniqueConstraintError') {
        throw new UserSafeError('Workflow already approved', 400);
      }
      throw err;
    }
  }

  async retrieveAllApprovedWorkflows(): Promise<ApprovedWorkflow[]> {
    const rows = await ApprovedWorkflowModel.findAll();
    return rows.map((row) => ({
      id: row.id,
      sha256: row.sha256,
      githubUrl: row.githubUrl,
      approvedBy: row.approvedBy,
      description: row.description,
    }));
  }

  async retrieveApprovedWorkflow(id: number): Promise<ApprovedWorkflow | null> {
    const row = await ApprovedWorkflowModel.findOne({
      where: { id },
    });
    if (!row) {
      return null;
    }
    return {
      id: row.id,
      sha256: row.sha256,
      githubUrl: row.githubUrl,
      approvedBy: row.approvedBy,
      description: row.description,
    };
  }

  async deleteApprovedWorkflow(id: number): Promise<void> {
    await ApprovedWorkflowModel.destroy({
      where: { id },
    });
  }

  async checkWorkflowApproval(sha256: string): Promise<boolean> {
    const row = await ApprovedWorkflowModel.findOne({
      where: { sha256 },
    });
    if (!row) {
      return false;
    }
    return true;
  }

  async createWorkflowExecution(req: WorkflowExecutionCreateRequest): Promise<WorkflowExecution> {
    const row = await WorkflowExecutionModel.create(req);
    return {
      workflowRunId: row.workflowRunId,
      approved: row.approved,
      codeRepositoryId: row.codeRepositoryId,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  }

  async retrieveAllWorkflowExecutions(): Promise<WorkflowExecution[]> {
    const rows = await WorkflowExecutionModel.findAll();
    return rows.map((row) => ({
      workflowRunId: row.workflowRunId,
      approved: row.approved,
      codeRepositoryId: row.codeRepositoryId,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    }));
  }

  async retrieveWorkflowExecution(workflowRunId: number): Promise<WorkflowExecution | null> {
    const row = await WorkflowExecutionModel.findOne({
      where: {
        workflowRunId,
      },
    });
    if (!row) {
      return null;
    }
    return {
      workflowRunId: row.workflowRunId,
      approved: row.approved,
      codeRepositoryId: row.codeRepositoryId,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  }

  async deleteWorkflowExecution(workflowRunId: number): Promise<void> {
    await WorkflowExecutionModel.destroy({
      where: {
        workflowRunId,
      },
    });
  }
}
