import express from 'express';
import type { Request, Response } from 'express';
import { Static, Type } from '@sinclair/typebox';

import * as repo from './repo';
import {
  exceptionSchema,
  ExceptionCreateRequest,
  exceptionCreateRequestSchema,
  ExceptionUpdateRequest,
  exceptionUpdateRequestSchema,
  exceptionTypeSchema,
  ExceptionTypeCreateRequest,
  exceptionTypeCreateRequestSchema,
  ExceptionTypeUpdateRequest,
  exceptionTypeUpdateRequestSchema,
} from './types';
import { UserSafeError } from '../helpers/errors';
import { parseIsoDateTimeInput } from '../helpers/inputHelpers';
import { rootLogger } from '../helpers/logger';
import { validateRequest } from '../helpers/requestHelper';
import { sendError, sendSuccess } from '../helpers/responseHelper';
import { idSchema } from '../helpers/schemas';
import openapi from '../openapi';

const logger = rootLogger.child({ module: 'exception' });
const openapiController = openapi.addController();

const pathParamsSchema = Type.Object({
  id: idSchema,
});

type PathParams = Static<typeof pathParamsSchema>;

openapiController.post('/exceptions', {
  summary: 'Create a new code check exception',
  operationId: 'addException',
  requestBody: {
    description: 'Exception information',
    required: true,
    content: {
      'application/json': {
        schema: exceptionCreateRequestSchema,
      },
    },
  },
  responses: {
    201: {
      description: 'Newly created exception',
      content: {
        'application/json': {
          schema: Type.Object({
            type: Type.String(),
            message: Type.String(),
            data: exceptionSchema,
          }),
        },
      },
    },
    400: { $ref: '#/components/responses/errorInvalidInput' },
  },
  tags: ['Exception'],
});
export async function addException(req: Request, res: Response): Promise<void> {
  try {
    if (!req.user?.isAdmin) {
      throw new UserSafeError('Access denied', 403);
    }

    const { value: input, error } = validateRequest<{
      body: ExceptionCreateRequest;
    }>(req, Type.Object({ body: exceptionCreateRequestSchema }));
    if (error) {
      throw new UserSafeError('Invalid input', 400, error);
    }
    let expiresAt: Date | undefined;
    if (input.body.expiresAt) {
      expiresAt = parseIsoDateTimeInput(input.body.expiresAt);
    }

    const exc = await repo.create({
      applicationId: input.body.applicationId,
      exceptionTypeId: input.body.exceptionTypeId,
      name: input.body.name,
      justification: input.body.justification,
      approvedBy: input.body.approvedBy,
      expiresAt,
    });

    sendSuccess(res, exc, {
      httpStatus: 201,
      message: 'Successfully added a new exception',
    });
  } catch (error) {
    logger.error(error);
    sendError(res, error);
  }
}

openapiController.get('/exceptions', {
  summary: 'List all code check exceptions',
  operationId: 'listExceptions',
  responses: {
    200: {
      description: 'List of exceptions',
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
  },
  tags: ['Exception'],
});
export async function listExceptions(_req: Request, res: Response): Promise<void> {
  try {
    const excs = await repo.findAll({
      attributes: [
        'id',
        'applicationId',
        'exceptionTypeId',
        'name',
        'justification',
        'approvedBy',
        'expiresAt',
      ],
    });

    sendSuccess(res, excs, {
      message: 'Successfully retrieved the list of exceptions',
    });
  } catch (error) {
    logger.error(error);
    sendError(res, error);
  }
}

openapiController.addParameter('/exceptions/{id}', {
  $ref: '#/components/parameters/objectId',
});

openapiController.get('/exceptions/{id}', {
  summary: 'Get an code check exception by its ID',
  operationId: 'getException',
  responses: {
    200: {
      description: 'Requested exception',
      content: {
        'application/json': {
          schema: Type.Object({
            type: Type.String(),
            message: Type.String(),
            data: exceptionSchema,
          }),
        },
      },
    },
    400: { $ref: '#/components/responses/errorInvalidInput' },
    404: { $ref: '#/components/responses/errorNotFound' },
  },
  tags: ['Exception'],
});
export async function getException(req: Request, res: Response): Promise<void> {
  try {
    const { value: input, error } = validateRequest<{
      params: PathParams;
    }>(req, Type.Object({ params: pathParamsSchema }));
    if (error) {
      throw new UserSafeError('Invalid input', 400, error);
    }

    const exc = await repo.findOne({
      where: { id: input.params.id },
      attributes: [
        'id',
        'applicationId',
        'exceptionTypeId',
        'name',
        'justification',
        'approvedBy',
        'expiresAt',
      ],
    });

    sendSuccess(res, exc, {
      message: 'Successfully retrieved the exception by id',
    });
  } catch (error) {
    logger.error(error);
    sendError(res, error);
  }
}

openapiController.put('/exceptions/{id}', {
  summary: 'Update a code check exception',
  operationId: 'updateException',
  requestBody: {
    description: 'Exception field updates',
    required: true,
    content: {
      'application/json': {
        schema: exceptionUpdateRequestSchema,
      },
    },
  },
  responses: {
    200: {
      description: 'Updated exception',
      content: {
        'application/json': {
          schema: Type.Object({
            type: Type.String(),
            message: Type.String(),
            data: exceptionSchema,
          }),
        },
      },
    },
    400: { $ref: '#/components/responses/errorInvalidInput' },
    404: { $ref: '#/components/responses/errorNotFound' },
  },
  tags: ['Exception'],
});
export async function updateException(req: Request, res: Response): Promise<void> {
  try {
    if (!req.user?.isAdmin) {
      throw new UserSafeError('Access denied', 403);
    }

    const { value: input, error } = validateRequest<{
      params: PathParams;
      body: ExceptionUpdateRequest;
    }>(req, Type.Object({ params: pathParamsSchema, body: exceptionUpdateRequestSchema }));
    if (error) {
      throw new UserSafeError('Invalid input', 400, error);
    }
    let expiresAt: Date | undefined;
    if (input.body.expiresAt) {
      expiresAt = parseIsoDateTimeInput(input.body.expiresAt);
    }

    const exc = await repo.findOne({
      where: { id: input.params.id },
      attributes: [
        'id',
        'applicationId',
        'exceptionTypeId',
        'name',
        'justification',
        'approvedBy',
        'expiresAt',
      ],
    });
    await exc.update({
      name: input.body.name || exc.name,
      justification: input.body.justification || exc.justification,
      expiresAt: expiresAt || exc.expiresAt,
      approvedBy: input.body.approvedBy || exc.approvedBy,
    });

    sendSuccess(res, exc, {
      message: 'Updated exception successfully',
    });
  } catch (error) {
    logger.error(error);
    sendError(res, error);
  }
}

openapiController.delete('/exceptions/{id}', {
  summary: 'Delete a code check exception',
  operationId: 'deleteException',
  responses: {
    204: { $ref: '#/components/responses/noContent' },
    400: { $ref: '#/components/responses/errorInvalidInput' },
    404: { $ref: '#/components/responses/errorNotFound' },
  },
  tags: ['Exception'],
});
export async function deleteException(req: Request, res: Response): Promise<void> {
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

    const exc = await repo.findOne({
      where: { id: input.params.id },
      attributes: [
        'id',
        'applicationId',
        'exceptionTypeId',
        'name',
        'justification',
        'approvedBy',
        'expiresAt',
      ],
    });
    await exc.destroy({ force: true });

    res.status(204).end();
  } catch (error) {
    logger.error(error);
    sendError(res, error);
  }
}

openapiController.post('/exception-types', {
  summary: 'Create a new code check exception type',
  operationId: 'addExceptionType',
  requestBody: {
    description: 'Checkmarx exception information',
    required: true,
    content: {
      'application/json': {
        schema: exceptionTypeCreateRequestSchema,
      },
    },
  },
  responses: {
    201: {
      description: 'Newly created exception type',
      content: {
        'application/json': {
          schema: Type.Object({
            type: Type.String(),
            message: Type.String(),
            data: exceptionTypeSchema,
          }),
        },
      },
    },
    400: { $ref: '#/components/responses/errorInvalidInput' },
  },
  tags: ['Exception Type'],
});
export async function addExceptionType(req: Request, res: Response): Promise<void> {
  try {
    if (!req.user?.isAdmin) {
      throw new UserSafeError('Access denied', 403);
    }

    const { value: input, error } = validateRequest<{
      body: ExceptionTypeCreateRequest;
    }>(req, Type.Object({ body: exceptionTypeCreateRequestSchema }));
    if (error) {
      throw new UserSafeError('Invalid input', 400, error);
    }

    const excType = await repo.createExceptionType({
      name: input.body.name,
    });

    sendSuccess(res, excType, {
      httpStatus: 201,
      message: 'Successfully added a new exception type',
    });
  } catch (error) {
    logger.error(error);
    sendError(res, error);
  }
}

openapiController.get('/exception-types', {
  summary: 'List all code check exception types',
  operationId: 'listExceptionTypes',
  responses: {
    200: {
      description: 'List of exception types',
      content: {
        'application/json': {
          schema: Type.Object({
            type: Type.String(),
            message: Type.String(),
            data: Type.Array(exceptionTypeSchema),
          }),
        },
      },
    },
  },
  tags: ['Exception Type'],
});
export async function listExceptionTypes(_req: Request, res: Response): Promise<void> {
  try {
    const apps = await repo.findAllExceptionTypes({
      attributes: ['id', 'name'],
    });

    sendSuccess(res, apps, {
      message: 'Successfully retrieved the list of exception types',
    });
  } catch (error) {
    logger.error(error);
    sendError(res, error);
  }
}

openapiController.addParameter('/exception-types/{id}', {
  $ref: '#/components/parameters/objectId',
});

openapiController.get('/exception-types/{id}', {
  summary: 'Get a code check exception type by its ID',
  operationId: 'getExceptionType',
  responses: {
    200: {
      description: 'Requested exception type',
      content: {
        'application/json': {
          schema: Type.Object({
            type: Type.String(),
            message: Type.String(),
            data: exceptionTypeSchema,
          }),
        },
      },
    },
    400: { $ref: '#/components/responses/errorInvalidInput' },
    404: { $ref: '#/components/responses/errorNotFound' },
  },
  tags: ['Exception Type'],
});
export async function getExceptionType(req: Request, res: Response): Promise<void> {
  try {
    const { value: input, error } = validateRequest<{
      params: PathParams;
    }>(req, Type.Object({ params: pathParamsSchema }));
    if (error) {
      throw new UserSafeError('Invalid input', 400, error);
    }

    const app = await repo.findOneExceptionType({
      where: { id: input.params.id },
      attributes: ['id', 'name'],
    });

    sendSuccess(res, app, {
      message: 'Successfully retrieved an exception type',
    });
  } catch (error) {
    logger.error(error);
    sendError(res, error);
  }
}

openapiController.put('/exception-types/{id}', {
  summary: 'Update a code check exception type',
  operationId: 'updateExceptionType',
  requestBody: {
    description: 'Checkmarx exception field updates',
    required: true,
    content: {
      'application/json': {
        schema: exceptionTypeUpdateRequestSchema,
      },
    },
  },
  responses: {
    200: {
      description: 'Updated exception type',
      content: {
        'application/json': {
          schema: Type.Object({
            type: Type.String(),
            message: Type.String(),
            data: exceptionTypeSchema,
          }),
        },
      },
    },
    400: { $ref: '#/components/responses/errorInvalidInput' },
    404: { $ref: '#/components/responses/errorNotFound' },
  },
  tags: ['Exception Type'],
});
export async function updateExceptionType(req: Request, res: Response): Promise<void> {
  try {
    if (!req.user?.isAdmin) {
      throw new UserSafeError('Access denied', 403);
    }

    const { value: input, error } = validateRequest<{
      params: PathParams;
      body: ExceptionTypeUpdateRequest;
    }>(req, Type.Object({ params: pathParamsSchema, body: exceptionTypeUpdateRequestSchema }));
    if (error) {
      throw new UserSafeError('Invalid input', 400, error);
    }

    const excType = await repo.findOneExceptionType({
      where: { id: input.params.id },
      attributes: ['id', 'name'],
    });
    await excType.update({
      name: input.body.name || excType.name,
    });

    sendSuccess(res, excType, {
      message: 'Updated exception type successfully',
    });
  } catch (error) {
    logger.error(error);
    sendError(res, error);
  }
}

openapiController.delete('/exception-types/{id}', {
  summary: 'Delete a code check exception type',
  operationId: 'deleteExceptionType',
  responses: {
    204: { $ref: '#/components/responses/noContent' },
    400: { $ref: '#/components/responses/errorInvalidInput' },
    404: { $ref: '#/components/responses/errorNotFound' },
  },
  tags: ['Exception Type'],
});
export async function deleteExceptionType(req: Request, res: Response): Promise<void> {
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

    const excType = await repo.findOneExceptionType({
      where: { id: input.params.id },
      attributes: ['id', 'name'],
    });
    await excType.destroy({ force: true });

    res.sendStatus(204).end();
  } catch (error) {
    logger.error(error);
    sendError(res, error);
  }
}

const router = express.Router();
router.post('/exceptions', addException);
router.get('/exceptions', listExceptions);
router.get('/exceptions/:id', getException);
router.put('/exceptions/:id', updateException);
router.delete('/exceptions/:id', deleteException);
router.post('/exception-types', addExceptionType);
router.get('/exception-types', listExceptionTypes);
router.get('/exception-types/:id', getExceptionType);
router.put('/exception-types/:id', updateExceptionType);
router.delete('/exception-types/:id', deleteExceptionType);

export default router;
