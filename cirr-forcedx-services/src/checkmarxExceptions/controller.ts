import express from 'express';
import type { Request, Response } from 'express';
import { Static, Type } from '@sinclair/typebox';

import * as repo from './repo';
import {
  checkmarxExceptionSchema,
  CheckmarxExceptionCreateRequest,
  checkmarxExceptionCreateRequestSchema,
  CheckmarxExceptionUpdateRequest,
  checkmarxExceptionUpdateRequestSchema,
} from './types';
import { applicationNameSchema } from '../applications/types';
import { ApplicationModel } from '../db';
import { UserSafeError } from '../helpers/errors';
import { parseCheckboxInput, parseIsoDateTimeInput } from '../helpers/inputHelpers';
import { rootLogger } from '../helpers/logger';
import { validateRequest } from '../helpers/requestHelper';
import { sendError, sendSuccess } from '../helpers/responseHelper';
import { idSchema } from '../helpers/schemas';
import openapi from '../openapi';

const logger = rootLogger.child({ module: 'checkmarxException' });
const openapiController = openapi.addController();

const pathParamsSchema = Type.Object({
  appName: applicationNameSchema,
});

type PathParams = Static<typeof pathParamsSchema>;

const idPathParamsSchema = Type.Object({
  id: idSchema,
});

type IdPathParams = Static<typeof idPathParamsSchema>;

const detailPageQuerySchema = Type.Object({
  edit: Type.Optional(Type.String()),
});

type DetailPageQueryParams = Static<typeof detailPageQuerySchema>;

openapiController.post('/applications/{appName}/checkmarx-exceptions', {
  summary: 'Create a new Checkmarx exception',
  operationId: 'addCheckmarxException',
  parameters: [
    {
      name: 'appName',
      in: 'path',
      description: 'Application name',
      required: true,
      schema: applicationNameSchema,
    },
  ],
  requestBody: {
    description: 'Checkmarx exception information',
    required: true,
    content: {
      'application/json': {
        schema: checkmarxExceptionCreateRequestSchema,
      },
    },
  },
  responses: {
    201: {
      description: 'Newly created Checkmarx exception',
      content: {
        'application/json': {
          schema: Type.Object({
            type: Type.String(),
            message: Type.String(),
            data: checkmarxExceptionSchema,
          }),
        },
      },
    },
    400: { $ref: '#/components/responses/errorInvalidInput' },
  },
  tags: ['Checkmarx Exception'],
});
export async function addCheckmarxException(req: Request, res: Response): Promise<void> {
  try {
    if (!req.user?.isAdmin) {
      throw new UserSafeError('Access denied', 403);
    }

    const { value: input, error } = validateRequest<{
      params: PathParams;
      body: CheckmarxExceptionCreateRequest;
    }>(
      req,
      Type.Object({
        params: pathParamsSchema,
        body: checkmarxExceptionCreateRequestSchema,
      })
    );
    if (error) {
      throw new UserSafeError('Invalid input', 400, error);
    }
    const expiresAt = parseIsoDateTimeInput(input.body.expiresAt);

    const checkmarxException = await repo.create({
      appName: input.params.appName,
      queryName: input.body.queryName,
      file: input.body.file,
      line: input.body.line,
      column: input.body.column,
      justification: input.body.justification,
      approvedBy: req.user.name,
      expiresAt,
    });

    if (req.accepts('html')) {
      res.redirect(`/checkmarx-exceptions/${checkmarxException.id}`);
    } else {
      sendSuccess(res, checkmarxException, {
        httpStatus: 201,
        message: 'Successfully added a new checkmarx exception',
      });
    }
  } catch (error) {
    logger.error(error);
    if (req.accepts('html')) {
      res.status(error.httpStatus ?? 500);
      res.render('applications/_name/checkmarx-exceptions.njk', {
        app: { name: req.params.appName },
        error,
      });
    } else {
      sendError(res, error);
    }
  }
}

openapiController.get('/checkmarx-exceptions', {
  summary: 'Get all Checkmarx exceptions',
  operationId: 'listCheckmarxExceptions',
  responses: {
    200: {
      description: 'List of Checkmarx exceptions',
      content: {
        'application/json': {
          schema: Type.Object({
            type: Type.String(),
            message: Type.String(),
            data: Type.Array(checkmarxExceptionSchema),
          }),
        },
      },
    },
  },
  tags: ['Checkmarx Exception'],
});
export async function listCheckmarxExceptions(_req: Request, res: Response): Promise<void> {
  try {
    const excs = await repo.findAll({
      attributes: [
        'id',
        'applicationId',
        'queryName',
        'file',
        'line',
        'column',
        'justification',
        'approvedBy',
        'expiresAt',
      ],
    });
    sendSuccess(res, excs, {
      message: 'Successfully retrieved the list of checkmarx exceptions',
    });
  } catch (error) {
    logger.error(error);
    sendError(res, error);
  }
}

openapiController.get('/applications/{appName}/checkmarx-exceptions', {
  summary: 'Get code check exceptions for an application',
  operationId: 'getApplicationCheckmarxExceptions',
  parameters: [
    {
      name: 'appName',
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
            data: Type.Array(checkmarxExceptionSchema),
          }),
        },
      },
    },
    400: { $ref: '#/components/responses/errorInvalidInput' },
    404: { $ref: '#/components/responses/errorNotFound' },
  },
  tags: ['Application'],
});
export async function getCheckmarxExceptionsForApplication(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const { value: input, error } = validateRequest<{
      params: PathParams;
    }>(req, Type.Object({ params: pathParamsSchema }));
    if (error) {
      throw new UserSafeError('Invalid input', 400, error);
    }

    const { app, checkmarxExceptions } = await repo.findForApp(input.params.appName);

    if (req.accepts('html')) {
      res.render('applications/_name/checkmarx-exceptions.njk', {
        app,
        checkmarxExceptions,
      });
    } else {
      sendSuccess(res, checkmarxExceptions);
    }
  } catch (error) {
    logger.error(error);
    sendError(res, error);
  }
}

openapiController.addParameter('/checkmarx-exceptions/{id}', {
  $ref: '#/components/parameters/objectId',
});

openapiController.get('/checkmarx-exceptions/{id}', {
  summary: 'Get a Checkmarx exception by its ID',
  operationId: 'getCheckmarxException',
  responses: {
    200: {
      description: 'Requested Checkmarx exception',
      content: {
        'application/json': {
          schema: Type.Object({
            type: Type.String(),
            message: Type.String(),
            data: checkmarxExceptionSchema,
          }),
        },
      },
    },
    400: { $ref: '#/components/responses/errorInvalidInput' },
    404: { $ref: '#/components/responses/errorNotFound' },
  },
  tags: ['Checkmarx Exception'],
});
export async function getCheckmarxException(req: Request, res: Response): Promise<void> {
  try {
    const { value: input, error } = validateRequest<{
      params: IdPathParams;
      query: DetailPageQueryParams;
    }>(
      req,
      Type.Object({
        params: idPathParamsSchema,
        query: detailPageQuerySchema,
      })
    );
    if (error) {
      throw new UserSafeError('Invalid input', 400, error);
    }

    const checkmarxException = await repo.findOne({
      where: { id: input.params.id },
      include: {
        model: ApplicationModel,
        as: 'application',
      },
      attributes: [
        'id',
        'applicationId',
        'queryName',
        'file',
        'line',
        'column',
        'justification',
        'approvedBy',
        'expiresAt',
      ],
    });

    if (req.accepts('html')) {
      res.render('checkmarx-exceptions/_id.njk', {
        checkmarxException,
        editMode: parseCheckboxInput(input.query.edit),
      });
    } else {
      sendSuccess(res, checkmarxException, {
        message: 'Successfully retrieved the exception by id',
      });
    }
  } catch (error) {
    logger.error(error);
    sendError(res, error);
  }
}

openapiController.put('/checkmarx-exceptions/{id}', {
  summary: 'Update a Checkmarx exception',
  operationId: 'updateCheckmarxException',
  requestBody: {
    description: 'Checkmarx exception field updates',
    required: true,
    content: {
      'application/json': {
        schema: checkmarxExceptionUpdateRequestSchema,
      },
    },
  },
  responses: {
    200: {
      description: 'Updated Checkmarx exception',
      content: {
        'application/json': {
          schema: Type.Object({
            type: Type.String(),
            message: Type.String(),
            data: checkmarxExceptionSchema,
          }),
        },
      },
    },
    400: { $ref: '#/components/responses/errorInvalidInput' },
    404: { $ref: '#/components/responses/errorNotFound' },
  },
  tags: ['Checkmarx Exception'],
});
export async function updateCheckmarxException(req: Request, res: Response): Promise<void> {
  try {
    if (!req.user?.isAdmin) {
      throw new UserSafeError('Access denied', 403);
    }

    const { value: input, error } = validateRequest<{
      params: IdPathParams;
      body: CheckmarxExceptionUpdateRequest;
    }>(
      req,
      Type.Object({ params: idPathParamsSchema, body: checkmarxExceptionUpdateRequestSchema })
    );
    if (error) {
      throw new UserSafeError('Invalid input', 400, error);
    }
    let expiresAt: Date | undefined;
    if (input.body.expiresAt) {
      expiresAt = parseIsoDateTimeInput(input.body.expiresAt);
    }

    const checkmarxException = await repo.findOne({
      where: { id: input.params.id },
      attributes: [
        'id',
        'queryName',
        'file',
        'line',
        'column',
        'justification',
        'approvedBy',
        'expiresAt',
      ],
    });
    await checkmarxException.update({
      queryName: input.body.queryName || checkmarxException.queryName,
      file: input.body.file || checkmarxException.file,
      line: input.body.line || checkmarxException.line,
      column: input.body.column || checkmarxException.column,
      justification: input.body.justification || checkmarxException.justification,
      approvedBy: req.user.name || checkmarxException.approvedBy,
      expiresAt: expiresAt || checkmarxException.expiresAt,
    });

    if (req.accepts('html')) {
      res.redirect(`/checkmarx-exceptions/${checkmarxException.id}`);
    } else {
      sendSuccess(res, checkmarxException, {
        message: 'Updated checkmarx exception successfully',
      });
    }
  } catch (error) {
    logger.error(error);
    sendError(res, error);
  }
}

openapiController.delete('/checkmarx-exceptions/{id}', {
  summary: 'Delete a Checkmarx exception',
  operationId: 'deleteCheckmarxException',
  responses: {
    204: { $ref: '#/components/responses/noContent' },
    400: { $ref: '#/components/responses/errorInvalidInput' },
    404: { $ref: '#/components/responses/errorNotFound' },
  },
  tags: ['Checkmarx Exception'],
});
export async function deleteCheckmarxException(req: Request, res: Response): Promise<void> {
  try {
    if (!req.user?.isAdmin) {
      throw new UserSafeError('Access denied', 403);
    }

    const { value: input, error } = validateRequest<{
      params: IdPathParams;
    }>(req, Type.Object({ params: idPathParamsSchema }));
    if (error) {
      throw new UserSafeError('Invalid input', 400, error);
    }

    const checkmarxException = await repo.findOne({
      where: { id: input.params.id },
      attributes: [
        'id',
        'applicationId',
        'queryName',
        'file',
        'line',
        'column',
        'justification',
        'approvedBy',
        'expiresAt',
      ],
      include: {
        model: ApplicationModel,
        as: 'application',
      },
    });
    await checkmarxException.destroy({ force: true });

    if (req.accepts('html')) {
      const appName = checkmarxException.application?.name;
      if (appName) {
        res.redirect(`/applications/${appName}/checkmarx-exceptions`);
      } else {
        res.redirect('/applications');
      }
    } else {
      res.status(204).end();
    }
  } catch (error) {
    logger.error(error);
    sendError(res, error);
  }
}

const router = express.Router();
router.post('/applications/:appName/checkmarx-exceptions', addCheckmarxException);
router.get('/checkmarx-exceptions', listCheckmarxExceptions);
router.get('/applications/:appName/checkmarx-exceptions', getCheckmarxExceptionsForApplication);
router.get('/checkmarx-exceptions/:id', getCheckmarxException);
router.put('/checkmarx-exceptions/:id', updateCheckmarxException);
router.post('/checkmarx-exceptions/:id', updateCheckmarxException);
router.delete('/checkmarx-exceptions/:id', deleteCheckmarxException);
router.post('/checkmarx-exceptions/:id/delete', deleteCheckmarxException);

export default router;
