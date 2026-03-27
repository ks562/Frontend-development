import fs from 'fs/promises';
import { createWriteStream } from 'fs';
import path from 'path';

import { S3Client } from '@aws-sdk/client-s3';
import { Upload } from '@aws-sdk/lib-storage';
import busboy from 'busboy';
import express from 'express';
import type { Request, Response, Router } from 'express';
import type { Sequelize } from 'sequelize';
import { Static, Type } from '@sinclair/typebox';

import EcsAppDeployer from './EcsAppDeployer';
import DeploymentDbRepo from './repo';
import {
  Deployment,
  deploymentSchema,
  DeploymentCreateRequest,
  deploymentCreateRequestSchema,
  DeploymentState,
  DeploymentSummary,
  deploymentSummarySchema,
  isDeploymentComplete,
  LogChunk,
  logChunkSchema,
} from './types';
import type { Config } from '../config';
import EnvironmentDbRepo from '../environments/repo';
import { UserSafeError } from '../helpers/errors';
import { parseGithubRepoUrl } from '../helpers/github';
import { parseIsoDateTimeInput } from '../helpers/inputHelpers';
import { rootLogger } from '../helpers/logger';
import poll from '../helpers/poll';
import { validateRequest } from '../helpers/requestHelper';
import { sendError, sendSuccess } from '../helpers/responseHelper';
import {
  idSchema,
  changeRequestIdSchema,
  isoDateTimeSchema,
  StringUnion,
} from '../helpers/schemas';
import { ServiceNow, ServiceNowChangeRequest } from '../servicenow';
import openapi from '../openapi';
import WorkflowCheckerDbRepo from '../workflowChecker/repo';

const logger = rootLogger.child({ module: 'deployments' });
const openapiController = openapi.addController();

const SERVICENOW_DEPLOYMENT_APPROVED = 'Deployment Approved';

const changeRequestParamsSchema = Type.Object({
  changeRequestId: changeRequestIdSchema,
});

type ChangeRequestParams = Static<typeof changeRequestParamsSchema>;

interface ChangeRequestStatus extends ServiceNowChangeRequest {
  deploymentApproval: boolean;
}

const deploymentIdParamsSchema = Type.Object({
  id: idSchema,
});

type DeploymentIdParams = Static<typeof deploymentIdParamsSchema>;

interface DeploymentListResponse {
  deployments: DeploymentSummary[];
}

const deploymentLogQuerySchema = Type.Object({
  after: Type.Optional(isoDateTimeSchema),
});

type DeploymentLogQuery = Static<typeof deploymentLogQuerySchema>;

const deploymentLogUpdateSchema = Type.Partial(
  Type.Object({
    state: StringUnion(Object.values(DeploymentState)),
    logChunk: logChunkSchema,
  })
);

interface DeploymentLogUpdate {
  state?: DeploymentState;
  logChunk?: LogChunk;
}

async function uploadStreamToS3(
  bucket: string,
  key: string,
  stream: NodeJS.ReadableStream
): Promise<string> {
  const req = new Upload({
    client: new S3Client({}),
    params: {
      Bucket: bucket,
      Key: key,
      Body: stream,
    },
  });
  await req.done();
  return `s3://${bucket}/${key}`;
}

export default function makeController(config: Config, db: Sequelize): Router {
  const router = express.Router();
  const repo = new DeploymentDbRepo(db);
  const workflowRepo = new WorkflowCheckerDbRepo();
  const environmentRepo = new EnvironmentDbRepo();
  const snow = new ServiceNow(config.serviceNow);
  const appDeployer = new EcsAppDeployer(
    config.serviceName,
    config.storage.appCodeBucket,
    config.appDeployer
  );

  openapiController.get('/deployments/change-request/{changeRequestId}', {
    summary: 'Get information about a ServiceNow Change Request',
    operationId: 'checkChangeRequest',
    parameters: [
      {
        name: 'changeRequestId',
        in: 'path',
        description: 'ServiceNow Change Request number',
        required: true,
        schema: changeRequestIdSchema,
      },
    ],
    responses: {
      200: {
        description: 'Change request information',
        content: {
          'application/json': {
            schema: Type.Object({
              type: Type.String(),
              message: Type.String(),
              data: Type.Object({
                number: Type.String(),
                approval: Type.String(),
                deploymentApproval: Type.Boolean(),
              }),
            }),
          },
        },
      },
      404: { $ref: '#/components/responses/errorNotFound' },
    },
    tags: ['Deployment'],
  });
  router.get(
    '/deployments/change-request/:changeRequestId',
    async (req: Request, res: Response) => {
      try {
        const { value: input, error } = validateRequest<{ params: ChangeRequestParams }>(
          req,
          Type.Object({
            params: changeRequestParamsSchema,
          })
        );
        if (error) {
          throw new UserSafeError('Invalid input', 400, error);
        }

        const changeRequest = await snow.getChangeRequest(input.params.changeRequestId);
        sendSuccess<ChangeRequestStatus>(res, {
          ...changeRequest,
          deploymentApproval: changeRequest.approval === SERVICENOW_DEPLOYMENT_APPROVED,
        });
      } catch (err) {
        logger.error(err);
        sendError(res, err);
      }
    }
  );

  openapiController.post('/deployments', {
    summary: 'Start a new code deployment',
    operationId: 'createDeployment',
    requestBody: {
      description: 'Deployment information',
      required: true,
      content: {
        'application/json': {
          schema: deploymentCreateRequestSchema,
        },
      },
    },
    responses: {
      200: {
        description: 'Information about the new deployment',
        content: {
          'application/json': {
            schema: Type.Object({
              type: Type.String(),
              message: Type.String(),
              data: deploymentSummarySchema,
            }),
          },
        },
      },
      400: { $ref: '#/components/responses/errorInvalidInput' },
    },
    tags: ['Deployment'],
  });
  router.post('/deployments', async (req: Request, res: Response) => {
    try {
      if (!req.user?.isDeployer) {
        throw new UserSafeError('Access denied', 403);
      }

      const { value: input, error } = validateRequest<{
        body: DeploymentCreateRequest;
      }>(
        req,
        Type.Object({
          body: deploymentCreateRequestSchema,
        })
      );
      if (error) {
        throw new UserSafeError('Invalid input', 400, error);
      }
      const { workflowRunId, environment: environmentName, changeRequestId } = input.body;

      const repository = parseGithubRepoUrl(input.body.repository, config.github.org);
      if (!repository) {
        throw new UserSafeError('Invalid input', 400, {
          errors: [
            {
              field: 'repository',
              error: 'Github repository is invalid',
            },
          ],
        });
      }
      if (repository.owner !== config.github.org) {
        throw new UserSafeError('Invalid input', 400, {
          errors: [
            {
              field: 'repository',
              error: `Repository must belong to ${config.github.org} the Github org`,
            },
          ],
        });
      }

      const run = await workflowRepo.retrieveWorkflowExecution(workflowRunId);
      if (!run || !run.approved) {
        logger.error('bad');
        throw new UserSafeError(
          'Your Github Actions workflow is not approved for deployments.',
          400
        );
      }

      const environment = await environmentRepo.retrieve(environmentName);
      const changeRequest = await snow.getChangeRequest(changeRequestId);
      if (
        environment.isApprovalRequired &&
        changeRequest.approval !== SERVICENOW_DEPLOYMENT_APPROVED
      ) {
        throw new UserSafeError(
          `Change request "${changeRequestId}" is not approved for deployment`,
          400
        );
      }

      const deployment = await repo.create({
        ...input.body,
        repository: repository.name,
      });
      sendSuccess<DeploymentSummary>(res, deployment);
    } catch (err) {
      logger.error(err);
      sendError(res, err);
    }
  });

  openapiController.get('/deployments', {
    summary: 'List all code deployments',
    operationId: 'listDeployments',
    responses: {
      200: {
        description: 'Information about the new deployment',
        content: {
          'application/json': {
            schema: Type.Object({
              type: Type.String(),
              message: Type.String(),
              data: Type.Object({
                deployments: Type.Array(deploymentSummarySchema),
              }),
            }),
          },
        },
      },
    },
    tags: ['Deployment'],
  });
  router.get('/deployments', async (_req: Request, res: Response) => {
    try {
      const deployments = await repo.retrieveAll();
      sendSuccess<DeploymentListResponse>(res, {
        deployments,
      });
    } catch (err) {
      logger.error(err);
      sendError(res, err);
    }
  });

  openapiController.addParameter('/deployments/{id}', {
    $ref: '#/components/parameters/objectId',
  });

  openapiController.get('/deployments/{id}', {
    summary: 'Get information about a deployment',
    operationId: 'getDeployment',
    responses: {
      200: {
        description: 'Information about the new deployment',
        content: {
          'application/json': {
            schema: Type.Object({
              type: Type.String(),
              message: Type.String(),
              data: deploymentSummarySchema,
            }),
          },
        },
      },
      400: { $ref: '#/components/responses/errorInvalidInput' },
      404: { $ref: '#/components/responses/errorNotFound' },
    },
    tags: ['Deployment'],
  });
  router.get('/deployments/:id', async (req: Request, res: Response) => {
    try {
      const { value: input, error } = validateRequest<{
        params: DeploymentIdParams;
      }>(
        req,
        Type.Object({
          params: deploymentIdParamsSchema,
        })
      );
      if (error) {
        throw new UserSafeError('Invalid path parameter(s)', 400, error);
        return;
      }
      const { id } = input.params;

      const deployment = await repo.retrieve(id);
      if (!deployment) {
        throw new UserSafeError(`Deployment not found for ID "${id}"`, 404);
      }

      sendSuccess<DeploymentSummary>(res, deployment);
    } catch (err) {
      logger.error(err);
      sendError(res, err);
    }
  });

  function getSingleFileUploadStream(
    req: Request,
    fileField: string,
    fileMimeType: string
  ): Promise<NodeJS.ReadableStream> {
    const bb = busboy({
      headers: req.headers,
      limits: {
        fields: 0,
        fileSize: config.storage.maxUploadBytes,
        files: 1,
      },
    });

    const result: Promise<NodeJS.ReadableStream> = new Promise((resolve, reject) => {
      bb.on('file', (fieldName: string, file: NodeJS.ReadableStream, info: busboy.FileInfo) => {
        if (fieldName !== fileField) {
          reject(new UserSafeError(`Received unexpected input field "${fieldName}".`, 400));
        }
        if (info.mimeType !== fileMimeType) {
          reject(
            new UserSafeError(`Expected MIME type "${fileMimeType}" not "${info.mimeType}"`, 400)
          );
        }
        resolve(file);
      });
      bb.on('fieldsLimit', () => {
        reject(new UserSafeError('Received unexpected input field.', 400));
      });
      bb.on('filesLimit', () => {
        reject(new UserSafeError('Only one file can be uploaded.', 400));
      });
    });

    req.pipe(bb);
    return result;
  }

  async function uploadAppCode(
    repository: string,
    runId: number,
    codeStream: NodeJS.ReadableStream
  ): Promise<string> {
    const bucket = config.storage.appCodeBucket;
    if (config.nodeEnv === 'development') {
      const repoPath = path.join('/tmp', bucket, repository);
      await fs.mkdir(repoPath, { recursive: true });
      const codePath = path.join(repoPath, `${runId}.tar.gz`);
      const fileStream = createWriteStream(codePath);
      const result = new Promise((resolve, reject) => {
        fileStream.on('finish', resolve);
        fileStream.on('error', reject);
      }).then(() => codePath);
      codeStream.pipe(fileStream);
      return result;
    }

    const key = path.join(repository, `${runId}.tar.gz`);
    return uploadStreamToS3(bucket, key, codeStream);
  }

  openapiController.post('/deployments/{id}/upload', {
    summary: 'Upload code for a deployment',
    operationId: 'uploadCodeForDeployment',
    parameters: [{ $ref: '#/components/parameters/objectId' }],
    requestBody: {
      description: 'ZIP of app source code',
      required: true,
      content: {
        'multipart/form-data': {
          schema: {
            properties: {
              code: {
                type: 'string',
                format: 'binary',
              },
            },
          },
        },
      },
    },
    responses: {
      204: { $ref: '#/components/responses/noContent' },
      400: { $ref: '#/components/responses/errorInvalidInput' },
      404: { $ref: '#/components/responses/errorNotFound' },
    },
    tags: ['Deployment'],
  });
  router.post('/deployments/:id/upload', async (req: Request, res: Response) => {
    try {
      if (!req.user?.isDeployer) {
        throw new UserSafeError('Access denied', 403);
      }

      const { value: input, error } = validateRequest<{ params: DeploymentIdParams }>(
        req,
        Type.Object({
          params: deploymentIdParamsSchema,
        })
      );
      if (error) {
        throw new UserSafeError('Invalid path parameter(s)', 400, error);
        return;
      }
      const { id } = input.params;

      const deployment = await repo.retrieve(id);
      if (!deployment) {
        throw new UserSafeError(`Deployment not found for ID "${id}"`, 404);
      }

      const isFirstUpload = await repo.updateState(
        id,
        DeploymentState.uploading,
        DeploymentState.created
      );
      if (!isFirstUpload) {
        throw new UserSafeError(`Code already uploaded for deployment "${id}"`, 400);
      }

      const codeStream = await getSingleFileUploadStream(req, 'code', 'application/x-tar');
      await uploadAppCode(deployment.repository, deployment.workflowRunId, codeStream);

      // Launch deployment now that code is uploaded
      const environment = await environmentRepo.retrieveWithCredentials(
        deployment.environment.name
      );
      await appDeployer.launchDeployment(deployment, environment);

      res.status(204).end();
    } catch (err) {
      logger.error(err);
      sendError(res, err);
    }
  });

  openapiController.addParameter('/deployments/{id}/logs', {
    $ref: '#/components/parameters/objectId',
  });

  openapiController.get('/deployments/{id}/logs', {
    summary: 'Get the log of a deployment',
    operationId: 'getDeploymentLog',
    parameters: [
      {
        name: 'after',
        in: 'query',
        description: 'Fetch logs after this timestamp',
        schema: isoDateTimeSchema,
      },
    ],
    responses: {
      200: {
        description: 'Information about the new deployment',
        content: {
          'application/json': {
            schema: Type.Object({
              type: Type.String(),
              message: Type.String(),
              data: deploymentSchema,
            }),
          },
        },
      },
      400: { $ref: '#/components/responses/errorInvalidInput' },
      404: { $ref: '#/components/responses/errorNotFound' },
    },
    tags: ['Deployment'],
  });
  router.get('/deployments/:id/logs', async (req: Request, res: Response) => {
    try {
      const { value: input, error } = validateRequest<{
        params: DeploymentIdParams;
        query: DeploymentLogQuery;
      }>(
        req,
        Type.Object({
          params: deploymentIdParamsSchema,
          query: deploymentLogQuerySchema,
        })
      );
      if (error) {
        throw new UserSafeError('Invalid input', 400, error);
      }
      const { id } = input.params;

      let after = new Date(0);
      if (input.query.after) {
        after = parseIsoDateTimeInput(input.query.after);
      }

      const deployment = await poll(
        (): Promise<Deployment | null> => repo.retrieveWithLogs(id, after),
        async (result: Deployment | null): Promise<boolean> => {
          if (!result) {
            return true;
          }
          return isDeploymentComplete(result.state) || result.logs.length > 0;
        },
        {
          // TODO add configuration variables for these
          times: 10,
          interval: 1000,
        }
      );

      if (!deployment) {
        throw new UserSafeError(`Deployment not found for ID "${id}"`, 404);
        return;
      }

      if (req.accepts('html')) {
        res.render('deployments/_id/logs.njk', {
          deployment,
        });
      } else {
        sendSuccess<Deployment>(res, deployment);
      }
    } catch (err) {
      logger.error(err);
      sendError(res, err);
    }
  });

  openapiController.post('/deployments/{id}/logs', {
    summary: 'Add logs to a deployment',
    operationId: 'addDeploymentLogs',
    requestBody: {
      description: 'Deployment log update',
      required: true,
      content: {
        'application/json': {
          schema: deploymentLogUpdateSchema,
        },
      },
    },
    responses: {
      204: { $ref: '#/components/responses/noContent' },
      400: { $ref: '#/components/responses/errorInvalidInput' },
      404: { $ref: '#/components/responses/errorNotFound' },
    },
    tags: ['Deployment'],
  });
  router.post('/deployments/:id/logs', async (req: Request, res: Response) => {
    try {
      if (!req.user?.isDeployer) {
        throw new UserSafeError('Access denied', 403);
      }

      const { value: input, error } = validateRequest<{
        params: DeploymentIdParams;
        body: DeploymentLogUpdate;
      }>(
        req,
        Type.Object({
          params: deploymentIdParamsSchema,
          body: deploymentLogUpdateSchema,
        })
      );
      if (error) {
        throw new UserSafeError('Invalid input', 400, error);
      }
      const { id } = input.params;
      const { state } = input.body;
      let logChunk: LogChunk | undefined;
      if (input.body.logChunk) {
        logChunk = {
          timestamp: new Date(input.body.logChunk.timestamp),
          content: input.body.logChunk.content,
        };
      }

      const deployment = await repo.retrieve(id);
      if (!deployment) {
        throw new UserSafeError(`Deployment not found for ID "${id}"`, 404);
      }

      if (isDeploymentComplete(deployment.state)) {
        throw new UserSafeError('Deployment is already complete', 400);
      } else if (deployment.state !== DeploymentState.running) {
        await repo.updateState(deployment.id, DeploymentState.running);
      }

      if (logChunk) {
        await repo.addLogs(deployment.id, logChunk);
      }

      if (state) {
        await repo.updateState(deployment.id, state);
      }

      res.status(204).end();
    } catch (err) {
      logger.error(err);
      sendError(res, err);
    }
  });

  openapiController.delete('/deployments/{id}', {
    summary: 'Delete a code deployment',
    operationId: 'deleteDeployment',
    responses: {
      204: { $ref: '#/components/responses/noContent' },
      400: { $ref: '#/components/responses/errorInvalidInput' },
      404: { $ref: '#/components/responses/errorNotFound' },
    },
    tags: ['Deployment'],
  });
  router.delete('/deployments/:id', async (req: Request, res: Response) => {
    try {
      if (!req.user?.isAdmin) {
        throw new UserSafeError('Access denied', 403);
      }

      const { value: input, error } = validateRequest<{ params: DeploymentIdParams }>(
        req,
        Type.Object({
          params: deploymentIdParamsSchema,
        })
      );
      if (error) {
        throw new UserSafeError('Invalid path parameter(s)', 400, error);
      }

      await repo.delete(input.params.id);
      res.status(204).end();
    } catch (err) {
      logger.error(err);
      sendError(res, err);
    }
  });

  return router;
}
