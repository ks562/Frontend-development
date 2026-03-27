import express from 'express';
import type { Request, Response } from 'express';
import { Static, Type } from '@sinclair/typebox';

import * as repo from './repo';
import {
  metadataTypeNameSchema,
  metadataTypeSchema,
  MetadataTypeCreateRequest,
  metadataTypeCreateRequestSchema,
  MetadataTypeUpdateRequest,
  metadataTypeUpdateRequestSchema,
} from './types';
import { UserSafeError } from '../helpers/errors';
import { parseCheckboxInput } from '../helpers/inputHelpers';
import { rootLogger } from '../helpers/logger';
import { validateRequest } from '../helpers/requestHelper';
import { sendError, sendSuccess } from '../helpers/responseHelper';
import openapi from '../openapi';

const logger = rootLogger.child({ module: 'metadataType' });
const openapiController = openapi.addController();

const pathParamsSchema = Type.Object({
  name: metadataTypeNameSchema,
});

type PathParams = Static<typeof pathParamsSchema>;

const detailPageQuerySchema = Type.Object({
  edit: Type.Optional(Type.String()),
});

type DetailPageQueryParams = Static<typeof detailPageQuerySchema>;

openapiController.get('/metadata-types', {
  summary: 'List all metadata types',
  operationId: 'listMetadataTypes',
  responses: {
    200: {
      description: 'List of metadata types',
      content: {
        'application/json': {
          schema: Type.Object({
            type: Type.String(),
            message: Type.String(),
            data: Type.Array(metadataTypeSchema),
          }),
        },
      },
    },
  },
  tags: ['Metadata Type'],
});
export async function listMetadataTypes(req: Request, res: Response): Promise<void> {
  try {
    const metadataTypes = await repo.findAll({
      attributes: ['id', 'name', 'directoryName', 'suffix', 'hasMetaFile', 'inFolder', 'children'],
      order: [['name', 'ASC']],
    });

    if (req.accepts('html')) {
      res.render('metadata-types/index.njk', {
        metadataTypes,
      });
    } else {
      sendSuccess(res, metadataTypes, {
        message: 'Successfully retrieved the list of SalesForce metadata types',
      });
    }
  } catch (error) {
    logger.error(error);
    sendError(res, error);
  }
}

openapiController.post('/metadata-types', {
  summary: 'Create a new metadata type',
  operationId: 'addMetadataType',
  requestBody: {
    description: 'Metadata type information',
    required: true,
    content: {
      'application/json': {
        schema: metadataTypeCreateRequestSchema,
      },
    },
  },
  responses: {
    201: {
      description: 'Newly created metadata type',
      content: {
        'application/json': {
          schema: Type.Object({
            type: Type.String(),
            message: Type.String(),
            data: metadataTypeSchema,
          }),
        },
      },
    },
    400: { $ref: '#/components/responses/errorInvalidInput' },
  },
  tags: ['Metadata Type'],
});
export async function addMetadataType(req: Request, res: Response): Promise<void> {
  try {
    if (!req.user?.isAdmin) {
      throw new UserSafeError('Access denied', 403);
    }

    const { value: input, error } = validateRequest<{
      body: MetadataTypeCreateRequest;
    }>(req, Type.Object({ body: metadataTypeCreateRequestSchema }));
    if (error) {
      throw new UserSafeError('Invalid input', 400, error);
    }



    const metadataType = await repo.create({
      name: input.body.name,
      directoryName: input.body.directoryName,
      suffix: input.body.suffix,
      hasMetaFile: parseCheckboxInput(input.body.hasMetaFile),
      inFolder: parseCheckboxInput(input.body.inFolder),
      children: input.body.children,
    });

    if (req.accepts('html')) {
      res.redirect(`/metadata-types/${metadataType.name}`);
    } else {
      sendSuccess(res, metadataType, {
        httpStatus: 201,
        message: 'Successfully added a new exception type',
      });
  }
  } catch (error) {
    logger.error(error);
    sendError(res, error);
  }
}

openapiController.addParameter('/metadata-types/{name}', {
  name: 'name',
  in: 'path',
  description: 'Metadata type name',
  required: true,
  schema: metadataTypeNameSchema,
});

openapiController.get('/metadata-types/{name}', {
  summary: 'Get a metadata type by its name',
  operationId: 'getMetadataType',
  responses: {
    200: {
      description: 'Requested metadata type',
      content: {
        'application/json': {
          schema: Type.Object({
            type: Type.String(),
            message: Type.String(),
            data: metadataTypeSchema,
          }),
        },
      },
    },
    400: { $ref: '#/components/responses/errorInvalidInput' },
    404: { $ref: '#/components/responses/errorNotFound' },
  },
  tags: ['Metadata Type'],
});
export async function getMetadataType(req: Request, res: Response): Promise<void> {
  try {
    const { value: input, error } = validateRequest<{
      params: PathParams;
      query: DetailPageQueryParams;
    }>(req, Type.Object({ params: pathParamsSchema }));
    if (error) {
      throw new UserSafeError('Invalid input', 400, error);
    }

    const metadataType = await repo.findOne({
      where: { name: input.params.name },
      attributes: ['id', 'name', 'directoryName', 'suffix', 'hasMetaFile', 'inFolder', 'children'],
    });


    if (req.accepts('html')) {
      res.render('metadata-types/_id/index.njk', {
        metadataType,
        editMode: parseCheckboxInput(input.query.edit),
      });
    } else {
      sendSuccess(res, metadataType, {
        message: 'Retrieved metadata type successfully',
      });
    }
  } catch (error) {
    logger.error(error);
    sendError(res, error);
  }
}

openapiController.put('/metadata-types/{name}', {
  summary: 'Update a metadata type',
  operationId: 'updateMetadataType',
  requestBody: {
    description: 'Metadata type field updates',
    required: true,
    content: {
      'application/json': {
        schema: metadataTypeUpdateRequestSchema,
      },
    },
  },
  responses: {
    200: {
      description: 'Updated metadata type',
      content: {
        'application/json': {
          schema: Type.Object({
            type: Type.String(),
            message: Type.String(),
            data: metadataTypeSchema,
          }),
        },
      },
    },
    400: { $ref: '#/components/responses/errorInvalidInput' },
    404: { $ref: '#/components/responses/errorNotFound' },
  },
  tags: ['Metadata Type'],
});
export async function updateMetadataType(req: Request, res: Response): Promise<void> {
  try {
    if (!req.user?.isAdmin) {
      throw new UserSafeError('Access denied', 403);
    }

    const { value: input, error } = validateRequest<{
      params: PathParams;
      body: MetadataTypeUpdateRequest;
    }>(
      req,
      Type.Object({
        params: pathParamsSchema,
        body: metadataTypeUpdateRequestSchema
      })
    );
    if (error) {
      throw new UserSafeError('Invalid input', 400, error);
    }

    const metadataType = await repo.findOne({
      where: { name: input.params.name },
      attributes: ['id', 'name', 'directoryName', 'suffix', 'hasMetaFile', 'inFolder', 'children'],
    });
    await metadataType.update({
      name: input.body.name || metadataType.name,
      directoryName: input.body.directoryName || metadataType.directoryName,
      suffix: input.body.suffix || metadataType.suffix,
      hasMetaFile: parseCheckboxInput(input.body.hasMetaFile),
      inFolder: parseCheckboxInput(input.body.inFolder),
      children: input.body.children || metadataType.children,
    });

    if (req.accepts('html')) {
      res.redirect(`/metadata-types/${input.body.name}`);
    } else {
      sendSuccess(res, metadataType, {
        message: 'Updated metadata type successfully',
      });
   }
  } catch (error) {
    logger.error(error);
    sendError(res, error);
  }
}

openapiController.delete('/metadata-types/{name}', {
  summary: 'Delete a metadata type',
  operationId: 'deleteMetadataType',
  responses: {
    204: { $ref: '#/components/responses/noContent' },
    400: { $ref: '#/components/responses/errorInvalidInput' },
    404: { $ref: '#/components/responses/errorNotFound' },
  },
  tags: ['Metadata Type'],
});
export async function deleteMetadataType(req: Request, res: Response): Promise<void> {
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

    const metadataType = await repo.findOne({
      where: { name: input.params.name },
      attributes: ['id', 'name', 'directoryName', 'suffix', 'hasMetaFile', 'inFolder', 'children'],
    });
    await metadataType.destroy({ force: true });

    if (req.accepts('html')) {
      res.redirect('/metadata-types');
    } else {
      res.status(204).end();
    }
  } catch (error) {
    logger.error(error);
    sendError(res, error);
  }
}

const router = express.Router();
router.get('/metadata-types', listMetadataTypes);
router.post('/metadata-types', addMetadataType);
router.get('/metadata-types/:name', getMetadataType);
router.put('/metadata-types/:name', updateMetadataType);
router.post('/metadata-types/:name', updateMetadataType);
router.delete('/metadata-types/:name', deleteMetadataType);
router.post('/metadata-types/:name/delete', deleteMetadataType);

export default router;
