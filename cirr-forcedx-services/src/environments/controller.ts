import express from 'express';
import type { Request, Response, Router } from 'express';
import { Static, Type } from '@sinclair/typebox';

import EnvironmentDbRepo from './repo';
import {
  environmentNameSchema,
  Environment,
  environmentSchema,
  EnvironmentCreateRequest,
  environmentCreateRequestSchema,
  EnvironmentUpdateRequest,
  environmentUpdateRequestSchema,
  salesforceConnectedAppCredentialsSchema,
  SalesforceConnectedAppCredentials,
} from './types';
import { UserSafeError } from '../helpers/errors';
import { parseCheckboxInput } from '../helpers/inputHelpers';
import { rootLogger } from '../helpers/logger';
import { validateRequest } from '../helpers/requestHelper';
import { sendError, sendSuccess } from '../helpers/responseHelper';
import openapi from '../openapi';

const logger = rootLogger.child({ module: 'deployments' });
const openapiController = openapi.addController();

const pathParamsSchema = Type.Object({
  name: environmentNameSchema,
});

type PathParams = Static<typeof pathParamsSchema>;

interface EnvironmentListResponse {
  environments: Environment[];
}

const detailPageQuerySchema = Type.Object({
  edit: Type.Optional(Type.String()),
});

type DetailPageQueryParams = Static<typeof detailPageQuerySchema>;

const salesforceLoginUrlRegexp =
  /^(https:\/\/)?((?:[a-zA-Z0-9][a-zA-Z0-9-]+)(?:\.[a-zA-Z0-9][a-zA-Z0-9-]+)*?)(\.salesforce\.com)?$/;

export function parseSalesforceLoginUrlPartial(partialUrl = ''): string {
  const match = partialUrl.match(salesforceLoginUrlRegexp);
  if (!match) {
    throw new UserSafeError('Invalid Salesforce login URL', 400);
  }
  return `https://${match[2]}.salesforce.com`;
}

export default function makeController(): Router {
  const router = express.Router();
  const repo = new EnvironmentDbRepo();

  openapiController.post('/environments', {
    summary: 'Create a new deployment environment',
    operationId: 'createEnvironment',
    requestBody: {
      description: 'Environment information',
      required: true,
      content: {
        'application/json': {
          schema: environmentCreateRequestSchema,
        },
      },
    },
    responses: {
      200: {
        description: 'Newly created environment',
        content: {
          'application/json': {
            schema: Type.Object({
              type: Type.String(),
              message: Type.String(),
              data: environmentSchema,
            }),
          },
        },
      },
      400: { $ref: '#/components/responses/errorInvalidInput' },
    },
    tags: ['Environment'],
  });
  router.post('/environments', async (req: Request, res: Response) => {
    try {
      if (!req.user?.isAdmin) {
        throw new UserSafeError('Access denied', 403);
      }

      const { value: input, error } = validateRequest<{
        body: EnvironmentCreateRequest;
      }>(
        req,
        Type.Object({
          body: environmentCreateRequestSchema,
        })
      );
      if (error) {
        throw new UserSafeError('Invalid input', 400, error);
      }

      const environment = await repo.create({
        name: input.body.name,
        isApprovalRequired: parseCheckboxInput(input.body.isApprovalRequired),
        loginUrl: parseSalesforceLoginUrlPartial(
          input.body.loginUrl ?? 'https://login.salesforce.com'
        ),
      });

      if (req.accepts('html')) {
        res.redirect(`/environments/${environment.name}`);
      } else {
        sendSuccess<Environment>(res, environment);
      }
    } catch (err) {
      logger.error(err);
      if (req.accepts('html')) {
        res.status(err.httpStatus ?? 500);
        res.render('environments/index.njk', {
          error: err,
        });
      } else {
        sendError(res, err);
      }
    }
  });

  openapiController.get('/environments', {
    summary: 'List deployment environments',
    operationId: 'listEnvironments',
    responses: {
      200: {
        description: 'List of deployment environments',
        content: {
          'application/json': {
            schema: Type.Object({
              type: Type.String(),
              message: Type.String(),
              data: Type.Object({
                environments: Type.Array(environmentSchema),
              }),
            }),
          },
        },
      },
    },
    tags: ['Environment'],
  });
  router.get('/environments', async (req: Request, res: Response) => {
    try {
      const environments = await repo.retrieveAll();
      if (req.accepts('html')) {
        res.render('environments/index.njk', {
          environments,
        });
      } else {
        sendSuccess<EnvironmentListResponse>(res, {
          environments,
        });
      }
    } catch (err) {
      logger.error(err);
      sendError(res, err);
    }
  });

  openapiController.addParameter('/environments/{name}', {
    name: 'name',
    in: 'path',
    description: 'Environment name',
    required: true,
    schema: environmentNameSchema,
  });

  openapiController.get('/environments/{name}', {
    summary: 'Get information about a deployment environment',
    operationId: 'getEnvironment',
    responses: {
      200: {
        description: 'Requested deployment environment',
        content: {
          'application/json': {
            schema: Type.Object({
              type: Type.String(),
              message: Type.String(),
              data: environmentSchema,
            }),
          },
        },
      },
      400: { $ref: '#/components/responses/errorInvalidInput' },
      404: { $ref: '#/components/responses/errorNotFound' },
    },
    tags: ['Environment'],
  });
  router.get('/environments/:name', async (req: Request, res: Response) => {
    try {
      const { value: input, error } = validateRequest<{
        params: PathParams;
        query: DetailPageQueryParams;
      }>(
        req,
        Type.Object({
          params: pathParamsSchema,
          query: detailPageQuerySchema,
        })
      );
      if (error) {
        throw new UserSafeError('Invalid input', 400, error);
      }
      const { name } = input.params;

      const environment = await repo.retrieve(name);

      if (req.accepts('html')) {
        res.render('environments/_id/index.njk', {
          environment,
          editMode: parseCheckboxInput(input.query.edit),
        });
      } else {
        sendSuccess<Environment>(res, environment);
      }
    } catch (err) {
      logger.error(err);
      sendError(res, err);
    }
  });

  async function updateEnvironmentHandler(req: Request, res: Response): Promise<void> {
    try {
      if (!req.user?.isAdmin) {
        throw new UserSafeError('Access denied', 403);
      }

      const { value: input, error } = validateRequest<{
        params: PathParams;
        body: EnvironmentUpdateRequest;
      }>(
        req,
        Type.Object({
          params: pathParamsSchema,
          body: environmentUpdateRequestSchema,
        })
      );
      if (error) {
        throw new UserSafeError('Invalid input', 400, error);
      }
      const { name } = input.params;

      const environment = await repo.update(name, {
        isApprovalRequired: parseCheckboxInput(input.body.isApprovalRequired),
        loginUrl: parseSalesforceLoginUrlPartial(
          input.body.loginUrl ?? 'https://login.salesforce.com'
        ),
      });
      if (req.accepts('html')) {
        res.redirect(`/environments/${name}`);
      } else {
        sendSuccess<Environment>(res, environment);
      }
    } catch (err) {
      if (req.accepts('html')) {
        res.status(err.httpStatus ?? 500);
        res.render('environments/_id/index.njk', {
          error: err,
          editMode: true,
        });
      } else {
        sendError(res, err);
      }
    }
  }

  openapiController.put('/environments/{name}', {
    summary: 'Update a deployment environment',
    operationId: 'updateEnvironment',
    requestBody: {
      description: 'Environment field updates',
      required: true,
      content: {
        'application/json': {
          schema: environmentUpdateRequestSchema,
        },
      },
    },
    responses: {
      200: {
        description: 'Updated deployment environment',
        content: {
          'application/json': {
            schema: Type.Object({
              type: Type.String(),
              message: Type.String(),
              data: environmentSchema,
            }),
          },
        },
      },
      400: { $ref: '#/components/responses/errorInvalidInput' },
      404: { $ref: '#/components/responses/errorNotFound' },
    },
    tags: ['Environment'],
  });
  router.put('/environments/:name', updateEnvironmentHandler);
  router.post('/environments/:name', updateEnvironmentHandler);

  async function unregisterEnvironmentHandler(req: Request, res: Response) {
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
      if (error !== null) {
        throw new UserSafeError('Invalid input', 400, error);
      }
      const { name } = input.params;

      await repo.delete(name);
      if (req.accepts('html')) {
        res.redirect('/environments');
      } else {
        res.status(204).end();
      }
    } catch (err) {
      logger.error(err);
      sendError(res, err);
    }
  }

  openapiController.delete('/environments/{name}', {
    summary: 'Delete a deployment environment',
    operationId: 'deleteEnvironment',
    responses: {
      204: { $ref: '#/components/responses/noContent' },
      400: { $ref: '#/components/responses/errorInvalidInput' },
      404: { $ref: '#/components/responses/errorNotFound' },
    },
    tags: ['Environment'],
  });
  router.delete('/environments/:name', unregisterEnvironmentHandler);
  router.post('/environments/:name/delete', unregisterEnvironmentHandler);

  router.get('/environments/:name/connected-app', async (req: Request, res: Response) => {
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
      const { name } = input.params;

      const environment = await repo.retrieve(name);

      if (req.accepts('html')) {
        res.render('environments/_id/connected-app.njk', {
          environment,
        });
      } else {
        sendError(res, new UserSafeError('This route is UI only', 400));
      }
    } catch (err) {
      logger.error(err);
      sendError(res, err);
    }
  });

  openapiController.post('/environments/{name}/connected-app', {
    summary: 'Set connected app credentials for an environment',
    operationId: 'setConnectedAppCredentials',
    parameters: [
      {
        name: 'name',
        description: 'Environment name',
        in: 'path',
        required: true,
        schema: environmentNameSchema,
      },
    ],
    requestBody: {
      description: 'Connected app credentials',
      required: true,
      content: {
        'application/json': {
          schema: salesforceConnectedAppCredentialsSchema,
        },
      },
    },
    responses: {
      200: {
        description: 'Status message',
        content: {
          'application/json': {
            schema: Type.Object({
              type: Type.String(),
              message: Type.String(),
            }),
          },
        },
      },
      400: { $ref: '#/components/responses/errorInvalidInput' },
      404: { $ref: '#/components/responses/errorNotFound' },
    },
    tags: ['Environment'],
  });
  router.post('/environments/:name/connected-app', async (req: Request, res: Response) => {
    try {
      if (!req.user?.isAdmin) {
        throw new UserSafeError('Access denied', 403);
      }

      const { value: input, error } = validateRequest<{
        params: PathParams;
        body: SalesforceConnectedAppCredentials;
      }>(
        req,
        Type.Object({
          params: pathParamsSchema,
          body: salesforceConnectedAppCredentialsSchema,
        })
      );
      if (error) {
        throw new UserSafeError('Invalid input', 400, error);
      }
      const { name } = input.params;

      await repo.setConnectedAppCredentials(name, input.body);

      if (req.accepts('html')) {
        req.flash('Successfully set connnected app credentials.', 'success');
        res.redirect(`/environments/${name}/connected-app`);
      } else {
        sendSuccess(res, {}, { message: 'Successfully set connnected app credentials.' });
      }
    } catch (err) {
      logger.error(err);
      if (req.accepts('html')) {
        res.status(err.httpStatus ?? 500);
        res.render('environments/_id/connected-app.njk', {
          error: err,
        });
      } else {
        sendError(res, err);
      }
    }
  });

  return router;
}
