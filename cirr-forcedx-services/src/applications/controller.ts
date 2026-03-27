import express from 'express';
import type { Request, Response } from 'express';
import { Static, Type } from '@sinclair/typebox';

import * as repo from './repo';
import {
  applicationSchema,
  applicationNameSchema,
  applicationCreateRequestSchema,
  ApplicationCreateRequest,
  applicationUpdateRequestSchema,
  ApplicationUpdateRequest,
} from './types';
import { CodeRepositoryModel } from '../codeRepositories/models';
import { ExceptionModel, ExceptionTypeModel } from '../db';
import { exceptionSchema } from '../exceptions/types';
import { UserSafeError } from '../helpers/errors';
import { rootLogger } from '../helpers/logger';
import { validateRequest } from '../helpers/requestHelper';
import { sendError, sendSuccess } from '../helpers/responseHelper';
import { idSchema } from '../helpers/schemas';
import openapi from '../openapi';

const logger = rootLogger.child({ module: 'application' });
const openapiController = openapi.addController();

const pathParamsSchema = Type.Object({
  name: applicationNameSchema,
});

type PathParams = Static<typeof pathParamsSchema>;

openapiController.post('/applications', {
  summary: 'Create a new application',
  operationId: 'addApplication',
  requestBody: {
    description: 'Application information',
    required: true,
    content: {
      'application/json': {
        schema: applicationCreateRequestSchema,
      },
    },
  },
  responses: {
    201: {
      description: 'Newly created application',
      content: {
        'application/json': {
          schema: Type.Object({
            type: Type.String(),
            message: Type.String(),
            data: applicationSchema,
          }),
        },
      },
    },
    400: { $ref: '#/components/responses/errorInvalidInput' },
  },
  tags: ['Application'],
});
export async function addApplication(req: Request, res: Response): Promise<void> {
  try {
    if (!req.user?.isAdmin) {
      throw new UserSafeError('Access denied', 403);
    }

    const { value: input, error } = validateRequest<{
      body: ApplicationCreateRequest;
    }>(req, Type.Object({ body: applicationCreateRequestSchema }));
    if (error) {
      throw new UserSafeError('Invalid input', 400, error);
    }

    const app = await repo.create({
      name: input.body.name,
    });

    if (req.accepts('html')) {
      res.redirect(`/applications/${app.name}`);
    } else {
      sendSuccess(res, app, {
        httpStatus: 201,
        message: 'Application created successfully',
      });
    }
  } catch (error) {
    logger.error(error);
    if (req.accepts('html')) {
      res.status(error.httpStatus ?? 500);
      res.render('applications/index.njk', {
        error,
      });
    } else {
      sendError(res, error);
    }
  }
}

openapiController.get('/applications', {
  summary: 'List all applications',
  operationId: 'listApplications',
  responses: {
    200: {
      description: 'List of applications',
      content: {
        'application/json': {
          schema: Type.Object({
            type: Type.String(),
            message: Type.String(),
            data: Type.Array(applicationSchema),
          }),
        },
      },
    },
  },
  tags: ['Application'],
});
export async function listApplications(req: Request, res: Response): Promise<void> {
  try {
    const apps = await repo.findAll({
      attributes: ['id', 'name'],
      order: [['name', 'ASC']],
    });
    if (apps === undefined) {
      logger.info('Returned apps were undefined');
    }

    if (req.accepts('html')) {
      res.render('applications/index.njk', {
        apps,
      });
    } else {
      sendSuccess(res, apps, {
        message: 'Retrieved the list of applications successfully',
      });
    }
  } catch (error) {
    logger.error(error);
    sendError(res, error);
  }
}

openapiController.addParameter('/applications/{name}', {
  name: 'name',
  in: 'path',
  description: 'Application name',
  required: true,
  schema: applicationNameSchema,
});

openapiController.get('/applications/{name}', {
  summary: 'Get an application by its name',
  operationId: 'getApplication',
  responses: {
    200: {
      description: 'Requested application',
      content: {
        'application/json': {
          schema: Type.Object({
            type: Type.String(),
            message: Type.String(),
            data: Type.Intersect([
              applicationSchema,
              Type.Object({
                codeRepositories: Type.Array(
                  Type.Object({
                    id: idSchema,
                    name: Type.String(),
                  })
                ),
              }),
            ]),
          }),
        },
      },
    },
    400: { $ref: '#/components/responses/errorInvalidInput' },
    404: { $ref: '#/components/responses/errorNotFound' },
  },
  tags: ['Application'],
});
export async function getApplication(req: Request, res: Response): Promise<void> {
  try {
    const { value: input, error } = validateRequest<{
      params: PathParams;
    }>(req, Type.Object({ params: pathParamsSchema }));
    if (error) {
      throw new UserSafeError('Invalid input', 400, error);
    }

    const app = await repo.findOne({
      where: { name: input.params.name },
      attributes: ['id', 'name'],
      include: {
        model: CodeRepositoryModel,
        as: 'codeRepositories',
      },
    });

    if (req.accepts('html')) {
      res.render('applications/_name/index.njk', {
        app,
      });
    } else {
      sendSuccess(res, app, {
        message: 'Successfully retrieved application by id',
      });
    }
  } catch (error) {
    logger.error(error);
    sendError(res, error);
  }
}

openapiController.get('/applications/{name}/exceptions', {
  summary: 'Get code check exceptions for an application',
  operationId: 'getApplicationExceptions',
  parameters: [
    {
      name: 'name',
      in: 'path',
      description: 'Application name',
      required: true,
      schema: applicationNameSchema,
    },
  ],
  responses: {
    200: {
      description: 'Exceptions for an application',
      content: {
        'application/json': {
          schema: Type.Object({
            type: Type.String(),
            message: Type.String(),
            data: Type.Array(exceptionSchema),
          }),
        },
      },
    },
    400: { $ref: '#/components/responses/errorInvalidInput' },
    404: { $ref: '#/components/responses/errorNotFound' },
  },
  tags: ['Application'],
});
export async function getApplicationExceptions(req: Request, res: Response): Promise<void> {
  try {
    const { value: input, error } = validateRequest<{
      params: PathParams;
    }>(req, Type.Object({ params: pathParamsSchema }));
    if (error) {
      throw new UserSafeError('Invalid input', 400, error);
    }

    const app = await repo.findOne({
      where: { name: input.params.name },
      include: {
        model: ExceptionModel,
        as: 'exceptions',
        include: [
          {
            model: ExceptionTypeModel,
            as: 'exceptionType',
          },
        ],
      },
      order: [
        ['exceptions', 'exceptionType', 'name', 'ASC'],
        ['exceptions', 'name', 'ASC'],
      ],
    });
    const rawExceptions = app.exceptions ?? [];
    const exceptions = rawExceptions.map((exc) => ({
      id: exc.id,
      name: exc.name,
      justification: exc.justification,
      approvedBy: exc.approvedBy,
      expiresAt: exc.expiresAt,
      exceptionType: exc.exceptionType?.name ?? 'unknown',
    }));

    if (req.accepts('html')) {
      res.render('applications/_name/exceptions.njk', {
        app,
        exceptions,
      });
    } else {
      sendSuccess(res, exceptions);
    }
  } catch (error) {
    logger.error(error);
    sendError(res, error);
  }
}

async function applicationSettings(req: Request, res: Response): Promise<void> {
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

    const app = await repo.findOne({
      where: { name: input.params.name },
    });

    if (req.accepts('html')) {
      res.render('applications/_name/settings.njk', {
        app,
      });
    } else {
      sendError(res, new UserSafeError('This route is UI only', 400));
    }
  } catch (error) {
    logger.error(error);
    sendError(res, error);
  }
}

openapiController.put('/applications/{name}', {
  summary: 'Update an application',
  operationId: 'updateApplication',
  requestBody: {
    description: 'Application information',
    required: true,
    content: {
      'application/json': {
        schema: applicationUpdateRequestSchema,
      },
    },
  },
  responses: {
    200: {
      description: 'Updated application',
      content: {
        'application/json': {
          schema: Type.Object({
            type: Type.String(),
            message: Type.String(),
            data: applicationSchema,
          }),
        },
      },
    },
    400: { $ref: '#/components/responses/errorInvalidInput' },
    404: { $ref: '#/components/responses/errorNotFound' },
  },
  tags: ['Application'],
});
export async function updateApplication(req: Request, res: Response): Promise<void> {
  try {
    if (!req.user?.isAdmin) {
      throw new UserSafeError('Access denied', 403);
    }

    const { value: input, error } = validateRequest<{
      params: PathParams;
      body: ApplicationUpdateRequest;
    }>(
      req,
      Type.Object({
        params: pathParamsSchema,
        body: applicationUpdateRequestSchema,
      })
    );
    if (error) {
      throw new UserSafeError('Invalid input', 400, error);
    }

    const app = await repo.findOne({
      where: { name: input.params.name },
      attributes: ['id', 'name'],
    });
    await app.update({
      name: input.body.name ?? app.name,
    });

    sendSuccess(res, app, {
      message: 'Application was updated successfully',
    });
  } catch (error) {
    logger.error(error);
    sendError(res, error);
  }
}

openapiController.delete('/applications/{name}', {
  summary: 'Delete an application',
  operationId: 'deleteApplication',
  responses: {
    204: { $ref: '#/components/responses/noContent' },
    400: { $ref: '#/components/responses/errorInvalidInput' },
    404: { $ref: '#/components/responses/errorNotFound' },
  },
  tags: ['Application'],
});
export async function deleteApplication(req: Request, res: Response): Promise<void> {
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

    const app = await repo.findOne({
      where: { name: input.params.name },
      attributes: ['id', 'name'],
    });
    await app.destroy({ force: true });

    if (req.accepts('html')) {
      res.redirect('/applications');
    } else {
      res.status(204).end();
    }
  } catch (error) {
    logger.error(error);
    sendError(res, error);
  }
}

const router = express.Router();
router.get('/applications', listApplications);
router.post('/applications', addApplication);
router.get('/applications/:name', getApplication);
router.get('/applications/:name/exceptions', getApplicationExceptions);
router.get('/applications/:name/settings', applicationSettings);
router.put('/applications/:name', updateApplication);
router.post('/applications/:name', updateApplication);
router.delete('/applications/:name', deleteApplication);
router.post('/applications/:name/delete', deleteApplication);

export default router;
