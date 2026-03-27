import express from 'express';
import type { Request, Response, Router } from 'express';
import { Static, Type } from '@sinclair/typebox';

import CodeRepositoryDbRepo from './repo';
import {
  CodeRepository,
  codeRepositorySchema,
  codeRepositoryCreateRequestSchema,
  codeRepositoryNameSchema,
} from './types';
import { deploymentSummarySchema } from '../deployments/types';
import { UserSafeError } from '../helpers/errors';
import { rootLogger } from '../helpers/logger';
import type { Config } from '../config';
import Github, { parseGithubRepoUrl } from '../helpers/github';
import { validateRequest } from '../helpers/requestHelper';
import { sendError, sendSuccess } from '../helpers/responseHelper';
import openapi from '../openapi';
import { workflowExecutionSchema } from '../workflowChecker/types';

const logger = rootLogger.child({ module: 'deployments' });
const openapiController = openapi.addController();

const pathParamsSchema = Type.Object({
  name: codeRepositoryNameSchema,
});

type PathParams = Static<typeof pathParamsSchema>;

interface CodeRepositoryListResponse {
  repositories: CodeRepository[];
}

export default function makeController(config: Config): Router {
  const router = express.Router();
  const repo = new CodeRepositoryDbRepo();
  const github = new Github(config.github.token, config.github.org);

  openapiController.post('/code-repositories', {
    summary: 'Register a code repository',
    operationId: 'registerCodeRepository',
    requestBody: {
      description: 'Code repository information',
      required: true,
      content: {
        'application/json': {
          schema: codeRepositoryCreateRequestSchema,
        },
      },
    },
    responses: {
      200: {
        description: 'Newly registered code repository',
        content: {
          'application/json': {
            schema: Type.Object({
              type: Type.String(),
              message: Type.String(),
              data: codeRepositoryNameSchema,
            }),
          },
        },
      },
      400: { $ref: '#/components/responses/errorInvalidInput' },
    },
    tags: ['Code Repository'],
  });
  router.post('/code-repositories', async (req: Request, res: Response) => {
    try {
      if (!req.user?.isAdmin) {
        throw new UserSafeError('Access denied', 403);
      }

      const { value: input, error } = validateRequest<{
        body: CodeRepository;
      }>(
        req,
        Type.Object({
          body: codeRepositoryCreateRequestSchema,
        })
      );
      if (error) {
        throw new UserSafeError('Invalid input', 400, error);
      }
      const { name, appPrefix } = input.body;

      const repository = parseGithubRepoUrl(name, config.github.org);
      if (!repository) {
        throw new UserSafeError('Invalid input', 400, {
          errors: [
            {
              field: 'name',
              error: 'Github repository is invalid',
            },
          ],
        });
      }
      if (repository.owner !== config.github.org) {
        throw new UserSafeError('Invalid input', 400, {
          errors: [
            {
              field: 'name',
              error: `Repository must belong to ${config.github.org} the Github org`,
            },
          ],
        });
      }

      if (!(await github.repositoryExists(repository.name))) {
        throw new UserSafeError(
          `Could not find repository "${repository.name}" in EliLillyCo Github org`,
          400
        );
      }

      const codeRepo = await repo.create({
        name: repository.name,
        appPrefix,
      });
      if (!codeRepo) {
        throw new UserSafeError(`Could not find app prefix "${appPrefix}"`, 404);
      }
      if (req.accepts('html')) {
        res.redirect(`/code-repositories/${codeRepo.name}`);
      } else {
        sendSuccess<CodeRepository>(res, codeRepo);
      }
    } catch (err) {
      logger.error(err);
      if (req.accepts('html')) {
        const appPrefixes = await repo.getAppPrefixes();
        res.status(err.httpStatus ?? 500);
        res.render('code-repositories/index.njk', {
          error: err,
          appPrefixes,
        });
      } else {
        sendError(res, err);
      }
    }
  });

  openapiController.get('/code-repositories', {
    summary: 'List all code repositories',
    operationId: 'listCodeRepositories',
    responses: {
      200: {
        description: 'List of code repositories',
        content: {
          'application/json': {
            schema: Type.Object({
              type: Type.String(),
              message: Type.String(),
              data: Type.Object({
                repositories: Type.Array(codeRepositorySchema),
              }),
            }),
          },
        },
      },
    },
    tags: ['Code Repository'],
  });
  router.get('/code-repositories', async (req: Request, res: Response) => {
    try {
      const codeRepos = await repo.retrieveAll();
      if (req.accepts('html')) {
        const appPrefixes = await repo.getAppPrefixes();
        res.render('code-repositories/index.njk', {
          codeRepos,
          githubOrg: config.github.org,
          appPrefixes,
        });
      } else {
        sendSuccess<CodeRepositoryListResponse>(res, {
          repositories: codeRepos,
        });
      }
    } catch (err) {
      logger.error(err);
      sendError(res, err);
    }
  });

  openapiController.addParameter('/code-repositories/{name}', {
    name: 'name',
    in: 'path',
    description: 'Name of a code repository',
    required: true,
    schema: codeRepositoryNameSchema,
  });

  openapiController.get('/code-repositories/{name}', {
    summary: 'Get information about a code repository',
    operationId: 'getCodeRepository',
    responses: {
      200: {
        description: 'Requested application',
        content: {
          'application/json': {
            schema: Type.Object({
              type: Type.String(),
              message: Type.String(),
              data: codeRepositorySchema,
            }),
          },
        },
      },
      400: { $ref: '#/components/responses/errorInvalidInput' },
      404: { $ref: '#/components/responses/errorNotFound' },
    },
    tags: ['Code Repository'],
  });
  router.get('/code-repositories/:name', async (req: Request, res: Response) => {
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
      const { name } = input.params;

      const codeRepo = await repo.retrieve(name);
      if (!codeRepo) {
        throw new UserSafeError(`Code repo named "${name}" not found`, 404);
      }

      if (req.accepts('html')) {
        res.render('code-repositories/_name/index.njk', {
          codeRepo,
          githubOrg: config.github.org,
        });
      } else {
        sendSuccess<CodeRepository>(res, codeRepo);
      }
    } catch (err) {
      logger.error(err);
      sendError(res, err);
    }
  });

  openapiController.get('/code-repositories/{name}/deployments', {
    summary: "Get a code repository's Salesforce deployments",
    operationId: 'getCodeRepositoryDeployments',
    responses: {
      200: {
        description: 'Deployments for code repository',
        content: {
          'application/json': {
            schema: Type.Object({
              type: Type.String(),
              message: Type.String(),
              data: Type.Array(deploymentSummarySchema),
            }),
          },
        },
      },
      400: { $ref: '#/components/responses/errorInvalidInput' },
      404: { $ref: '#/components/responses/errorNotFound' },
    },
    tags: ['Code Repository'],
  });
  router.get('/code-repositories/:name/deployments', async (req: Request, res: Response) => {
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
      const { name } = input.params;

      // TODO retrieve this information in one DB query
      const codeRepo = await repo.retrieve(name);
      if (!codeRepo) {
        throw new UserSafeError(`Code repo named "${name}" not found`, 404);
      }
      const deployments = await repo.getDeployments(codeRepo.name);
      if (!deployments) {
        throw new UserSafeError(`Code repo named "${name}" not found`, 404);
      }

      if (req.accepts('html')) {
        res.render('code-repositories/_name/deployments.njk', {
          codeRepo,
          deployments,
        });
      } else {
        sendSuccess(res, deployments);
      }
    } catch (err) {
      logger.error(err);
      sendError(res, err);
    }
  });

  router.get('/code-repositories/:name/settings', async (req: Request, res: Response) => {
    try {
      if (!req.user?.isAdmin) {
        throw new UserSafeError('Access denied', 403);
      }

      const { value: input, error } = validateRequest<{
        params: PathParams;
      }>(req, Type.Object({ params: pathParamsSchema }));
      if (error) {
        throw new UserSafeError('Invalid input', 400, error);
      }
      const { name } = input.params;

      const codeRepo = await repo.retrieve(name);
      if (!codeRepo) {
        throw new UserSafeError(`Code repo named "${name}" not found`, 404);
      }

      if (req.accepts('html')) {
        res.render('code-repositories/_name/settings.njk', {
          codeRepo,
        });
      } else {
        sendError(res, new UserSafeError('This route is UI only', 400));
      }
    } catch (error) {
      logger.error(error);
      sendError(res, error);
    }
  });

  openapiController.get('/code-repositories/{name}/workflow-executions', {
    summary: "Get a code repository's Github Actions workflow executions",
    operationId: 'getCodeRepositoryWorkflowExecutions',
    responses: {
      200: {
        description: 'Workflow executions for code repository',
        content: {
          'application/json': {
            schema: Type.Object({
              type: Type.String(),
              message: Type.String(),
              data: Type.Array(workflowExecutionSchema),
            }),
          },
        },
      },
      400: { $ref: '#/components/responses/errorInvalidInput' },
      404: { $ref: '#/components/responses/errorNotFound' },
    },
    tags: ['Code Repository'],
  });
  router.get(
    '/code-repositories/:name/workflow-executions',
    async (req: Request, res: Response) => {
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
        const { name } = input.params;

        // TODO retrieve this information in one DB query
        const codeRepo = await repo.retrieve(name);
        if (!codeRepo) {
          throw new UserSafeError(`Code repo named "${name}" not found`, 404);
        }
        const workflowExecutions = await repo.getWorkflowExecutions(codeRepo.name);
        if (!workflowExecutions) {
          throw new UserSafeError(`Code repo named "${name}" not found`, 404);
        }

        if (req.accepts('html')) {
          res.render('code-repositories/_name/workflow-executions.njk', {
            codeRepo,
            workflowExecutions,
          });
        } else {
          sendSuccess(res, workflowExecutions);
        }
      } catch (err) {
        logger.error(err);
        sendError(res, err);
      }
    }
  );

  async function unregisterCodeRepositoryHandler(req: Request, res: Response) {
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

      await repo.delete(input.params.name);
      if (req.accepts('html')) {
        res.redirect('/code-repositories');
      } else {
        res.status(204).end();
      }
    } catch (err) {
      logger.error(err);
      sendError(res, err);
    }
  }

  openapiController.delete('/code-repositories/{name}', {
    summary: 'Unregister a code repository',
    operationId: 'unregisterCodeRepository',
    responses: {
      204: { $ref: '#/components/responses/noContent' },
      400: { $ref: '#/components/responses/errorInvalidInput' },
      404: { $ref: '#/components/responses/errorNotFound' },
    },
    tags: ['Code Repository'],
  });
  router.delete('/code-repositories/:name', unregisterCodeRepositoryHandler);
  router.post('/code-repositories/:name/delete', unregisterCodeRepositoryHandler);

  return router;
}
