import express from 'express';
import type { Request, Response } from 'express';
import { Static, Type } from '@sinclair/typebox';

import * as repo from './repo';
import {
  permissionSchema,
  PermissionCreateRequest,
  permissionCreateRequestSchema,
  PermissionUpdateRequest,
  permissionUpdateRequestSchema,
} from './types';
import { UserSafeError } from '../helpers/errors';
import { parseCheckboxInput } from '../helpers/inputHelpers';
import { rootLogger } from '../helpers/logger';
import { validateRequest } from '../helpers/requestHelper';
import { sendError, sendSuccess } from '../helpers/responseHelper';
import { idSchema } from '../helpers/schemas';
import openapi from '../openapi';

const logger = rootLogger.child({ module: 'permission' });
const openapiController = openapi.addController();

const pathParamsSchema = Type.Object({
  id: idSchema,
});

type PathParams = Static<typeof pathParamsSchema>;

const detailPageQuerySchema = Type.Object({
  edit: Type.Optional(Type.String()),
});

type DetailPageQueryParams = Static<typeof detailPageQuerySchema>;

openapiController.get('/permissions', {
  summary: 'List all permissions',
  operationId: 'listPermissions',
  responses: {
    200: {
      description: 'List of Salesforce permissions',
      content: {
        'application/json': {
          schema: Type.Object({
            type: Type.String(),
            message: Type.String(),
            data: Type.Array(permissionSchema),
          }),
        },
      },
    },
  },
  tags: ['Permission'],
});
export async function listPermissions(req: Request, res: Response): Promise<void> {
  try {
    const permissions = await repo.findAll({
      attributes: ['id', 'name', 'apiName', 'description', 'rating', 'notes'],
      order: [['apiName', 'ASC']],
    });

    if (req.accepts('html')) {
      res.render('permissions/index.njk', {
        permissions,
      });
    } else {
      sendSuccess(res, permissions, {
        message: 'Successfully retrieved the list of permissions.',
      });
    }
  } catch (error) {
    logger.error(error);
    sendError(res, error);
  }
}

openapiController.get('/permissions/{id}', {
  summary: 'Get a permission by its ID',
  operationId: 'getPermission',
  parameters: [
    {
      name: 'id',
      description: 'Permission ID',
      in: 'path',
      required: true,
      schema: idSchema,
    },
  ],
  responses: {
    200: {
      description: 'Requested permission',
      content: {
        'application/json': {
          schema: Type.Object({
            type: Type.String(),
            message: Type.String(),
            data: permissionSchema,
          }),
        },
      },
    },
    400: { $ref: '#/components/responses/errorInvalidInput' },
    404: { $ref: '#/components/responses/errorNotFound' },
  },
  tags: ['Permission'],
});
export async function getPermission(req: Request, res: Response): Promise<void> {
  try {
    const { value: input, error } = validateRequest<{
      params: PathParams;
      query: DetailPageQueryParams;
    }>(req, Type.Object({ params: pathParamsSchema, query: detailPageQuerySchema }));
    if (error) {
      throw new UserSafeError('Invalid input', 400, error);
    }

    const permission = await repo.findOne({
      where: { id: input.params.id },
      attributes: ['id', 'name', 'apiName', 'description', 'rating', 'notes'],
    });
    if (req.accepts('html')) {
      res.render('permissions/_id/index.njk', {
        permission,
        editMode: parseCheckboxInput(input.query.edit),
      });
    } else {
      sendSuccess(res, permission, {
        message: 'Successfully retrieved permission by id',
      });
    }
  } catch (error) {
    logger.error(error);
    sendError(res, error);
  }
}

openapiController.post('/permissions', {
  summary: 'Create a new permission',
  operationId: 'addPermission',
  requestBody: {
    description: 'Permission information',
    required: true,
    content: {
      'application/json': {
        schema: permissionCreateRequestSchema,
      },
    },
  },
  responses: {
    201: {
      description: 'Newly created permission',
      content: {
        'application/json': {
          schema: Type.Object({
            type: Type.String(),
            message: Type.String(),
            data: permissionSchema,
          }),
        },
      },
    },
    400: { $ref: '#/components/responses/errorInvalidInput' },
  },
  tags: ['Permission'],
});
export async function addPermission(req: Request, res: Response): Promise<void> {
  try {
    if (!req.user?.isAdmin) {
      throw new UserSafeError('Access denied', 403);
    }

    const { value: input, error } = validateRequest<{
      body: PermissionCreateRequest;
    }>(req, Type.Object({ body: permissionCreateRequestSchema }));
    if (error) {
      throw new UserSafeError('Invalid input', 400, error);
    }

    const permission = await repo.create({
      name: input.body.name,
      apiName: input.body.apiName,
      description: input.body.description,
      rating: input.body.rating,
      notes: input.body.notes,
    });

    if (req.accepts('html')) {
      res.redirect(`/permissions/${permission.id}`);
    } else {
      sendSuccess(res, permission, {
        httpStatus: 201,
        message: 'Successfully added a new permission',
      });
    }
  } catch (error) {
    logger.error(error);
    if (req.accepts('html')) {
      res.status(error.httpStatus ?? 500);
      res.render('permissions/index.njk', {
        error,
      });
    } else {
      sendError(res, error);
    }
  }
}

openapiController.put('/permissions/{id}', {
  summary: 'Update a permission',
  operationId: 'updatePermission',
  parameters: [
    {
      name: 'id',
      description: 'Permission ID',
      in: 'path',
      required: true,
      schema: idSchema,
    },
  ],
  requestBody: {
    description: 'Permission information',
    required: true,
    content: {
      'application/json': {
        schema: permissionUpdateRequestSchema,
      },
    },
  },
  responses: {
    200: {
      description: 'Updated permission',
      content: {
        'application/json': {
          schema: Type.Object({
            type: Type.String(),
            message: Type.String(),
            data: permissionSchema,
          }),
        },
      },
    },
    400: { $ref: '#/components/responses/errorInvalidInput' },
    404: { $ref: '#/components/responses/errorNotFound' },
  },
  tags: ['Permission'],
});
export async function updatePermission(req: Request, res: Response): Promise<void> {
  try {
    if (!req.user?.isAdmin) {
      throw new UserSafeError('Access denied', 403);
    }

    const { value: input, error } = validateRequest<{
      params: PathParams;
      body: PermissionUpdateRequest;
    }>(
      req,
      Type.Object({
        params: pathParamsSchema,
        body: permissionUpdateRequestSchema,
      })
    );
    if (error) {
      throw new UserSafeError('Invalid input', 400, error);
    }

    const permission = await repo.findOne({
      where: { id: input.params.id },
      attributes: ['id', 'name', 'apiName', 'description', 'rating', 'notes'],
    });
    await permission.update({
      name: input.body.name || permission.name,
      apiName: input.body.apiName || permission.apiName,
      description: input.body.description || permission.description,
      rating: input.body.rating || permission.rating,
      notes: input.body.notes || permission.notes,
    });

    if (req.accepts('html')) {
      res.redirect(`/permissions/${input.params.id}`);
    } else {
      sendSuccess(res, permission, {
        message: 'Updated permission successfully',
      });
    }
  } catch (error) {
    logger.error(error);
    sendError(res, error);
  }
}

openapiController.delete('/permissions/{id}', {
  summary: 'Delete a permission',
  operationId: 'deletePermission',
  parameters: [
    {
      name: 'id',
      description: 'Permission ID',
      in: 'path',
      required: true,
      schema: idSchema,
    },
  ],
  responses: {
    204: { $ref: '#/components/responses/noContent' },
    400: { $ref: '#/components/responses/errorInvalidInput' },
    404: { $ref: '#/components/responses/errorNotFound' },
  },
  tags: ['Permission'],
});
export async function deletePermission(req: Request, res: Response): Promise<void> {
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

    const permission = await repo.findOne({
      where: { id: input.params.id },
      attributes: ['id', 'name', 'apiName', 'description', 'rating', 'notes'],
    });
    await permission.destroy({ force: true });

    if (req.accepts('html')) {
      res.redirect('/permissions');
    } else {
      res.status(204).end();
    }
  } catch (error) {
    logger.error(error);
    sendError(res, error);
  }
}

const router = express.Router();
router.get('/permissions', listPermissions);
router.post('/permissions', addPermission);
router.get('/permissions/:id', getPermission);
router.put('/permissions/:id', updatePermission);
router.post('/permissions/:id', updatePermission);
router.delete('/permissions/:id', deletePermission);
router.post('/permissions/:id/delete', deletePermission);

export default router;
