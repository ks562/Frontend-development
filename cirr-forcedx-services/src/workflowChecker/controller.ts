import express from 'express';
import type { Request, Response, Router } from 'express';
import { Static, Type } from '@sinclair/typebox';

import { WorkflowChecker, GithubWorkflowJobWebhook } from '.';
import WorkflowCheckerDbRepo from './repo';
import {
  ApprovedWorkflow,
  approvedWorkflowSchema,
  ApproveWorkflowRequest,
  approvedWorkflowRequestSchema,
  WorkflowExecution,
  workflowExecutionSchema,
} from './types';
import CodeRepositoryDbRepo from '../codeRepositories/repo';
import type { Config } from '../config';
import { githubWebhooks } from '../githubWebhooks';
import { UserSafeError } from '../helpers/errors';
import { rootLogger } from '../helpers/logger';
import { idSchema } from '../helpers/schemas';
import { validateRequest } from '../helpers/requestHelper';
import { sendError, sendSuccess } from '../helpers/responseHelper';
import Github from '../helpers/github';
import openapi from '../openapi';

const logger = rootLogger.child({ module: 'deployments' });
const openapiController = openapi.addController();

const pathParamsSchema = Type.Object({
  id: idSchema,
});

type PathParams = Static<typeof pathParamsSchema>;

interface ApprovedWorkflowListResponse {
  workflows: ApprovedWorkflow[];
}

const workflowExecutionPathParamsSchema = Type.Object({
  runId: idSchema,
});

type WorkflowExecutionPathParams = Static<typeof workflowExecutionPathParamsSchema>;

interface WorkflowExecutionListResponse {
  workflowExecutions: WorkflowExecution[];
}

export default function makeController(config: Config): Router {
  const router = express.Router();
  const github = new Github(config.github.token, config.github.org);
  const codeRepositoryRepo = new CodeRepositoryDbRepo();
  const workflowCheckerRepo = new WorkflowCheckerDbRepo();
  const checker = new WorkflowChecker(github, codeRepositoryRepo, workflowCheckerRepo);

  openapiController.post('/approved-workflows', {
    summary: 'Approve a Github Actions workflow for Salesforce deployments',
    operationId: 'approveWorkflow',
    requestBody: {
      description: 'Github Actions workflow file information',
      required: true,
      content: {
        'application/json': {
          schema: approvedWorkflowRequestSchema,
        },
      },
    },
    responses: {
      200: {
        description: 'Information about newly approved workflow',
        content: {
          'application/json': {
            schema: Type.Object({
              type: Type.String(),
              message: Type.String(),
              data: approvedWorkflowSchema,
            }),
          },
        },
      },
      400: { $ref: '#/components/responses/errorInvalidInput' },
    },
    tags: ['Approved Workflow'],
  });
  router.post('/approved-workflows', async (req: Request, res: Response) => {
    try {
      if (!req.user?.isAdmin) {
        throw new UserSafeError('Access denied', 403);
      }

      const { value: input, error } = validateRequest<{ body: ApproveWorkflowRequest }>(
        req,
        Type.Object({
          body: approvedWorkflowRequestSchema,
        })
      );
      if (error) {
        throw new UserSafeError('Invalid input', 400, error);
      }

      const approvedWorkflow = await checker.approveWorkflow(input.body);
      if (req.accepts('html')) {
        res.redirect(`/approved-workflows/${approvedWorkflow.id}`);
      } else {
        sendSuccess<ApprovedWorkflow>(res, approvedWorkflow);
      }
    } catch (err) {
      logger.error(err);
      if (req.accepts('html')) {
        res.status(err.httpStatus ?? 500);
        res.render('approved-workflows/index.njk', {
          error: err,
        });
      } else {
        sendError(res, err);
      }
    }
  });

  openapiController.get('/approved-workflows', {
    summary: 'List all Github Actions workflows approved for Salesforce deployments',
    operationId: 'listApprovedWorkflows',
    responses: {
      200: {
        description: 'List of approved workflow versions',
        content: {
          'application/json': {
            schema: Type.Object({
              type: Type.String(),
              message: Type.String(),
              data: Type.Object({
                workflows: Type.Array(approvedWorkflowSchema),
              }),
            }),
          },
        },
      },
      404: { $ref: '#/components/responses/errorNotFound' },
    },
    tags: ['Approved Workflow'],
  });
  router.get('/approved-workflows', async (req: Request, res: Response) => {
    try {
      const workflows = await workflowCheckerRepo.retrieveAllApprovedWorkflows();
      if (req.accepts('html')) {
        res.render('approved-workflows/index.njk', {
          workflows,
        });
      } else {
        sendSuccess<ApprovedWorkflowListResponse>(res, {
          workflows,
        });
      }
    } catch (err) {
      logger.error(err);
      sendError(res, err);
    }
  });

  openapiController.addParameter('/approved-workflows/{id}', {
    $ref: '#/components/parameters/objectId',
  });

  openapiController.get('/approved-workflows/{id}', {
    summary: 'Get information about a Github Actions workflow approved for Salesforce deployments',
    operationId: 'getApprovedWorkflow',
    responses: {
      200: {
        description: 'Information about an approved workflow version',
        content: {
          'application/json': {
            schema: Type.Object({
              type: Type.String(),
              message: Type.String(),
              data: approvedWorkflowSchema,
            }),
          },
        },
      },
      400: { $ref: '#/components/responses/errorInvalidInput' },
      404: { $ref: '#/components/responses/errorNotFound' },
    },
    tags: ['Approved Workflow'],
  });
  router.get('/approved-workflows/:id', async (req: Request, res: Response) => {
    try {
      const { value: input, error } = validateRequest<{ params: PathParams }>(
        req,
        Type.Object({
          params: pathParamsSchema,
        })
      );
      if (error) {
        throw new UserSafeError('Invalid input', 400, error);
      }
      const { id } = input.params;

      const workflow = await workflowCheckerRepo.retrieveApprovedWorkflow(id);
      if (!workflow) {
        sendError(res, new UserSafeError(`Approved workflow not found for ID "${id}"`, 404));
        return;
      }
      if (req.accepts('html')) {
        res.render('approved-workflows/_id.njk', {
          workflow,
        });
      } else {
        sendSuccess<ApprovedWorkflow>(res, workflow);
      }
    } catch (err) {
      logger.error(err);
      sendError(res, err);
    }
  });

  async function unapproveWorkflowHandler(req: Request, res: Response) {
    try {
      if (!req.user?.isAdmin) {
        throw new UserSafeError('Access denied', 403);
      }

      const { value: input, error } = validateRequest<{ params: PathParams }>(
        req,
        Type.Object({
          params: pathParamsSchema,
        })
      );
      if (error) {
        throw new UserSafeError('Invalid input', 400, error);
      }

      await workflowCheckerRepo.deleteApprovedWorkflow(input.params.id);
      if (req.accepts('html')) {
        res.redirect('/approved-workflows');
      } else {
        res.status(204).end();
      }
    } catch (err) {
      logger.error(err);
      sendError(res, err);
    }
  }

  openapiController.delete('/approved-workflows/{id}', {
    summary: 'Unapprove a Github Actions workflow for Salesforce deployments',
    operationId: 'deleteApprovedWorkflow',
    responses: {
      204: { $ref: '#/components/responses/noContent' },
      400: { $ref: '#/components/responses/errorInvalidInput' },
      404: { $ref: '#/components/responses/errorNotFound' },
    },
    tags: ['Approved Workflow'],
  });
  router.delete('/approved-workflows/:id', unapproveWorkflowHandler);
  router.post('/approved-workflows/:id/delete', unapproveWorkflowHandler);

  // Workflow execution is done via a Github webhook instead of our REST
  // API
  githubWebhooks.on('workflow_job', async (body: GithubWorkflowJobWebhook, deliveryId: string) => {
    try {
      logger.info(
        {
          deliveryId,
          repository: body.repository.name,
        },
        'Received workflow_job webhook'
      );

      const result = await checker.checkWorkflowJobWebhook(body);
      if (result.skip) {
        logger.info(
          {
            deliveryId,
            reason: result.reason,
            repository: body.repository.name,
          },
          'Skipped workflow_job webhook'
        );
        return;
      }

      const repo = await codeRepositoryRepo.retrieve(body.repository.name);
      if (!repo) {
        throw new UserSafeError('Repository is not registered', 404, {
          deliveryId,
          repository: body.repository.name,
        });
      }

      const approval = await checker.checkWorkflowApproval(
        body.repository.name,
        config.github.workflowPath,
        body.workflow_job.head_sha
      );

      await workflowCheckerRepo.createWorkflowExecution({
        workflowRunId: body.workflow_job.run_id,
        approved: approval,
        codeRepositoryId: repo.id,
      });
    } catch (err) {
      logger.error(err);
    }
  });

  openapiController.get('/workflow-executions', {
    summary: 'List all Github Actions workflow executions',
    operationId: 'listWorkflowExecution',
    responses: {
      200: {
        description: 'List of workflow executions',
        content: {
          'application/json': {
            schema: Type.Object({
              type: Type.String(),
              message: Type.String(),
              data: Type.Object({
                workflowExecutions: Type.Array(workflowExecutionSchema),
              }),
            }),
          },
        },
      },
    },
    tags: ['Workflow Execution'],
  });
  router.get('/workflow-executions', async (_req: Request, res: Response) => {
    try {
      const executions = await workflowCheckerRepo.retrieveAllWorkflowExecutions();
      sendSuccess<WorkflowExecutionListResponse>(res, {
        workflowExecutions: executions,
      });
    } catch (err) {
      logger.error(err);
      sendError(res, err);
    }
  });

  openapiController.addParameter('/workflow-executions/{runId}', {
    name: 'runId',
    in: 'path',
    description: 'Github Actions workflow run ID',
    required: true,
    schema: idSchema,
  });

  openapiController.get('/workflow-executions/{runId}', {
    summary: 'Get information about a Github Actions workflow execution',
    operationId: 'getWorkflowExecution',
    responses: {
      200: {
        description: 'Workflow execution',
        content: {
          'application/json': {
            schema: Type.Object({
              type: Type.String(),
              message: Type.String(),
              data: workflowExecutionSchema,
            }),
          },
        },
      },
      400: { $ref: '#/components/responses/errorInvalidInput' },
      404: { $ref: '#/components/responses/errorNotFound' },
    },
    tags: ['Workflow Execution'],
  });
  router.get('/workflow-executions/:runId', async (req: Request, res: Response) => {
    try {
      const { value: input, error } = validateRequest<{ params: WorkflowExecutionPathParams }>(
        req,
        Type.Object({
          params: workflowExecutionPathParamsSchema,
        })
      );
      if (error) {
        throw new UserSafeError('Invalid input', 400, error);
      }
      const { runId } = input.params;

      const execution = await workflowCheckerRepo.retrieveWorkflowExecution(runId);
      if (!execution) {
        throw new UserSafeError(`Workflow execution not found for ID "${runId}"`, 404);
      }
      sendSuccess<WorkflowExecution>(res, execution);
    } catch (err) {
      logger.error(err);
      sendError(res, err);
    }
  });

  openapiController.delete('/workflow-executions/{runId}', {
    summary: 'Unapprove a Github Actions workflow for Salesforce deployments',
    operationId: 'deleteWorkflowExecution',
    responses: {
      204: { $ref: '#/components/responses/noContent' },
      400: { $ref: '#/components/responses/errorInvalidInput' },
      404: { $ref: '#/components/responses/errorNotFound' },
    },
    tags: ['Workflow Execution'],
  });
  router.delete('/workflow-executions/:runId', async (req: Request, res: Response) => {
    try {
      if (!req.user?.isAdmin) {
        throw new UserSafeError('Access denied', 403);
      }

      const { value: input, error } = validateRequest<{ params: WorkflowExecutionPathParams }>(
        req,
        Type.Object({
          params: workflowExecutionPathParamsSchema,
        })
      );
      if (error) {
        throw new UserSafeError('Invalid input', 400, error);
      }

      await workflowCheckerRepo.deleteWorkflowExecution(input.params.runId);
      res.status(204).end();
    } catch (err) {
      logger.error(err);
      sendError(res, err);
    }
  });

  return router;
}
