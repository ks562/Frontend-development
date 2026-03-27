import express from 'express';
import type { Request, Response } from 'express';
import { Static, Type } from '@sinclair/typebox';

import * as repo from './repo';
import {
  regexTemplateTypeSchema,
  RegexTemplateTypeCreateRequest,
  regexTemplateTypeCreateRequestSchema,
  RegexTemplateTypeUpdateRequest,
  regexTemplateTypeUpdateRequestSchema,
  regexTemplateSchema,
  RegexTemplateCreateRequest,
  regexTemplateCreateRequestSchema,
  RegexTemplateUpdateRequest,
  regexTemplateUpdateRequestSchema,
} from './types';
import { RegexTemplateModel } from '../db';
import { UserSafeError } from '../helpers/errors';
import { rootLogger } from '../helpers/logger';
import { validateRequest } from '../helpers/requestHelper';
import { sendError, sendSuccess } from '../helpers/responseHelper';
import { idSchema } from '../helpers/schemas';
import openapi from '../openapi';
import { parseCheckboxInput } from '../helpers/inputHelpers';

const logger = rootLogger.child({ module: 'regexTemplate' });
const openapiController = openapi.addController();

const pathParamsSchema = Type.Object({
  id: idSchema,
});

const detailPageQuerySchema = Type.Object({
  edit: Type.Optional(Type.String()),
});

type PathParams = Static<typeof pathParamsSchema>;
type DetailPageQueryParams = Static<typeof detailPageQuerySchema>;

openapiController.post('/regex-templates', {
  summary: 'Create a Regex template',
  operationId: 'addRegexTemplate',
  requestBody: {
    description: 'Exception information',
    required: true,
    content: {
      'application/json': {
        schema: regexTemplateCreateRequestSchema,
      },
    },
  },
  responses: {
    201: {
      description: 'Newly created regex template',
      content: {
        'application/json': {
          schema: Type.Object({
            type: Type.String(),
            message: Type.String(),
            data: regexTemplateSchema,
          }),
        },
      },
    },
    400: { $ref: '#/components/responses/errorInvalidInput' },
  },
  tags: ['Regex Template'],
});
export async function addRegexTemplate(req: Request, res: Response): Promise<void> {
  try {
    if (!req.user?.isAdmin) {
      throw new UserSafeError('Access denied', 403);
    }

    const { value: input, error } = validateRequest<{
      body: RegexTemplateCreateRequest;
    }>(req, Type.Object({ body: regexTemplateCreateRequestSchema }));
    if (error) {
      throw new UserSafeError('Invalid input', 400, error);
    }

    const regexTemplate = await repo.create({
      regexTemplateTypeId: input.body.regexTemplateTypeId,
      pattern: input.body.pattern,
      description: input.body.description,
      approvedBy: input.body.approvedBy,
    });

    if (req.accepts('html')) {
      res.redirect(`/regex-templates/${regexTemplate.id}`);
    } else {
      sendSuccess(res, regexTemplate, {
        httpStatus: 201,
        message: 'Successfully added a regex template',
      });
    }
  } catch (error) {
    logger.error(error);
    if (req.accepts('html')) {
      res.status(error.httpStatus ?? 500);
      const regexTemplateTypes = await repo.findAllTemplateTypes({ attributes: ['id', 'name'] });
      res.render('regex-templates/index.njk', {
        error,
        regexTemplateTypes,
      });
    } else {
      sendError(res, error);
    }
  }
}

openapiController.get('/regex-templates', {
  summary: 'List all Regex templates',
  operationId: 'listRegexTemplates',
  parameters: [
    {
      name: 'type',
      in: 'query',
      description: 'Filter list to only this regex template type',
      schema: Type.String(),
    },
  ],
  responses: {
    200: {
      description: 'List of regex templates',
      content: {
        'application/json': {
          schema: Type.Object({
            type: Type.String(),
            message: Type.String(),
            data: Type.Array(regexTemplateSchema),
          }),
        },
      },
    },
  },
  tags: ['Regex Template'],
});
export async function listRegexTemplates(req: Request, res: Response): Promise<void> {
  try {
    let regexTemplates: RegexTemplateModel[] = [];

    if (req.query.type) {
      const typeName = req.query.type;
      if (Array.isArray(typeName)) {
        // TODO support selecting multiple types
        throw new UserSafeError('Only one regex type can be provided', 400);
      }
      const templateType = await repo.findOneTemplateType({
        where: { name: typeName },
        include: {
          model: RegexTemplateModel,
          as: 'regexTemplates',
        },
      });
      regexTemplates = templateType.regexTemplates ?? [];
    } else {
      regexTemplates = await repo.findAll({
        attributes: ['id', 'regexTemplateTypeId', 'pattern', 'description', 'approvedBy'],
      });
    }
    if (req.accepts('html')) {
      const regexTemplateTypes = await repo.findAllTemplateTypes({ attributes: ['id', 'name'] });
      res.render('regex-templates/index.njk', {
        regexTemplates,
        regexTemplateTypes,
      });
    } else {
      sendSuccess(res, regexTemplates, {
        message: 'Successfully retrieved the list of regular expressions',
      });
    }
  } catch (error) {
    logger.error(error);
    sendError(res, error);
  }
}

openapiController.addParameter('/regex-templates/{id}', {
  $ref: '#/components/parameters/objectId',
});

openapiController.get('/regex-templates/{id}', {
  summary: 'Get a Regex template by its ID',
  operationId: 'getRegexTemplate',
  responses: {
    200: {
      description: 'Requested exception',
      content: {
        'application/json': {
          schema: Type.Object({
            type: Type.String(),
            message: Type.String(),
            data: regexTemplateSchema,
          }),
        },
      },
    },
    400: { $ref: '#/components/responses/errorInvalidInput' },
    404: { $ref: '#/components/responses/errorNotFound' },
  },
  tags: ['Regex Template'],
});
export async function getRegexTemplate(req: Request, res: Response): Promise<void> {
  try {
    const { value: input, error } = validateRequest<{
      params: PathParams;
      query: DetailPageQueryParams;
    }>(req, Type.Object({ params: pathParamsSchema, query: detailPageQuerySchema }));
    if (error) {
      throw new UserSafeError('Invalid input', 400, error);
    }

    const regexTemplate = await repo.findOne({
      where: { id: input.params.id },
      attributes: ['id', 'regexTemplateTypeId', 'pattern', 'description', 'approvedBy'],
    });
    const templateType = await repo.findOneTemplateType({
      where: { id: regexTemplate.regexTemplateTypeId },
      attributes: ['id', 'name'],
    });

    if (req.accepts('html')) {
      res.render('regex-templates/_id/index.njk', {
        regexTemplate,
        templateTypeName: templateType.name,
        editMode: parseCheckboxInput(input.query.edit),
      });
    } else {
      sendSuccess(res, regexTemplate, {
        message: 'Successfully retrieved regex template',
      });
    }
  } catch (error) {
    logger.error(error);
    sendError(res, error);
  }
}

openapiController.put('/regex-templates/{id}', {
  summary: 'Update a Regex template',
  operationId: 'updateRegexTemplate',
  requestBody: {
    description: 'Exception field updates',
    required: true,
    content: {
      'application/json': {
        schema: regexTemplateUpdateRequestSchema,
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
            data: regexTemplateSchema,
          }),
        },
      },
    },
    400: { $ref: '#/components/responses/errorInvalidInput' },
    404: { $ref: '#/components/responses/errorNotFound' },
  },
  tags: ['Regex Template'],
});
export async function updateRegexTemplate(req: Request, res: Response): Promise<void> {
  try {
    if (!req.user?.isAdmin) {
      throw new UserSafeError('Access denied', 403);
    }

    const { value: input, error } = validateRequest<{
      params: PathParams;
      body: RegexTemplateUpdateRequest;
    }>(req, Type.Object({ params: pathParamsSchema, body: regexTemplateUpdateRequestSchema }));
    if (error) {
      throw new UserSafeError('Invalid input', 400, error);
    }

    const regexTemplate = await repo.findOne({
      where: { id: input.params.id },
      attributes: ['id', 'regexTemplateTypeId', 'pattern', 'description', 'approvedBy'],
    });
    await regexTemplate.update({
      pattern: input.body.pattern || regexTemplate.pattern,
      description: input.body.description || regexTemplate.description,
      approvedBy: input.body.approvedBy || regexTemplate.approvedBy,
    });
    if (req.accepts('html')) {
      res.redirect(`/regex-templates/${input.params.id}`);
    } else {
      sendSuccess(res, regexTemplate, {
        message: 'Successfully updated regex template by ID',
      });
    }
  } catch (error) {
    logger.error(error);
    if (req.accepts('html')) {
      res.status(error.httpStatus ?? 500);
      res.render('regex-templates/_id/index.njk', {
        error,
      });
    } else {
      sendError(res, error);
    }
  }
}

openapiController.delete('/regex-templates/{id}', {
  summary: 'Delete a Regex template',
  operationId: 'deleteRegexTemplate',
  responses: {
    204: { $ref: '#/components/responses/noContent' },
    400: { $ref: '#/components/responses/errorInvalidInput' },
    404: { $ref: '#/components/responses/errorNotFound' },
  },
  tags: ['Regex Template'],
});
export async function deleteRegexTemplate(req: Request, res: Response): Promise<void> {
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

    const regexTemplate = await repo.findOne({
      where: { id: input.params.id },
      attributes: ['id', 'regexTemplateTypeId', 'pattern', 'description', 'approvedBy'],
    });
    await regexTemplate.destroy({ force: true });

    if (req.accepts('html')) {
      res.redirect('/regex-templates');
    } else {
      res.status(204).end();
    }
  } catch (error) {
    logger.error(error);
    sendError(res, error);
  }
}

openapiController.post('/regex-template-types', {
  summary: 'Create a Regex template type',
  operationId: 'addRegexTemplateType',
  requestBody: {
    description: 'Checkmarx exception information',
    required: true,
    content: {
      'application/json': {
        schema: regexTemplateTypeCreateRequestSchema,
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
            data: regexTemplateTypeSchema,
          }),
        },
      },
    },
    400: { $ref: '#/components/responses/errorInvalidInput' },
  },
  tags: ['Regex Template Type'],
});
export async function addRegexTemplateType(req: Request, res: Response): Promise<void> {
  try {
    if (!req.user?.isAdmin) {
      throw new UserSafeError('Access denied', 403);
    }

    const { value: input, error } = validateRequest<{
      body: RegexTemplateTypeCreateRequest;
    }>(req, Type.Object({ body: regexTemplateTypeCreateRequestSchema }));
    if (error) {
      throw new UserSafeError('Invalid input', 400, error);
    }

    const regexType = await repo.createTemplateType({
      name: input.body.name,
    });
    if (req.accepts('html')) {
      res.redirect(`/regex-template-types/${regexType.id}`);
    } else {
      sendSuccess(res, regexType, {
        httpStatus: 201,
        message: 'Successfully added a new exception type',
      });
    }
  } catch (error) {
    logger.error(error);
    if (req.accepts('html')) {
      res.status(error.httpStatus ?? 500);
      res.render('regex-template-types/index.njk', {
        error,
      });
    } else {
      sendError(res, error);
    }
  }
}

openapiController.get('/regex-template-types', {
  summary: 'List all the Regex template types',
  operationId: 'listRegexTemplateTypes',
  responses: {
    200: {
      description: 'List of exception types',
      content: {
        'application/json': {
          schema: Type.Object({
            type: Type.String(),
            message: Type.String(),
            data: Type.Array(regexTemplateTypeSchema),
          }),
        },
      },
    },
  },
  tags: ['Regex Template Type'],
});
export async function listRegexTemplateTypes(req: Request, res: Response): Promise<void> {
  try {
    const regexTypes = await repo.findAllTemplateTypes({ attributes: ['id', 'name'] });
    if (req.accepts('html')) {
      res.render('regex-template-types/index.njk', {
        regexTemplateTypes: regexTypes,
      });
    } else {
      sendSuccess(res, regexTypes, {
        message: 'Successfully retrieved the list of regular expression types',
      });
    }
  } catch (error) {
    logger.error(error);
    sendError(res, error);
  }
}

openapiController.addParameter('/regex-template-types/{id}', {
  $ref: '#/components/parameters/objectId',
});

openapiController.get('/regex-template-types/{id}', {
  summary: 'Get a Regex template type by its ID',
  operationId: 'getRegexTemplateType',
  responses: {
    200: {
      description: 'Requested exception type',
      content: {
        'application/json': {
          schema: Type.Object({
            type: Type.String(),
            message: Type.String(),
            data: regexTemplateTypeSchema,
          }),
        },
      },
    },
    400: { $ref: '#/components/responses/errorInvalidInput' },
    404: { $ref: '#/components/responses/errorNotFound' },
  },
  tags: ['Regex Template Type'],
});
export async function getRegexTemplateType(req: Request, res: Response): Promise<void> {
  try {
    const { value: input, error } = validateRequest<{
      params: PathParams;
      query: DetailPageQueryParams;
    }>(req, Type.Object({ params: pathParamsSchema, query: detailPageQuerySchema }));
    if (error) {
      throw new UserSafeError('Invalid input', 400, error);
    }

    const templateType = await repo.findOneTemplateType({
      where: { id: input.params.id },
      attributes: ['id', 'name'],
    });
    if (req.accepts('html')) {
      res.render('regex-template-types/_id/index.njk', {
        templateType,
        editMode: parseCheckboxInput(input.query.edit),
      });
    } else {
      sendSuccess(res, templateType, {
        message: 'Successful Regex template type',
      });
    }
  } catch (error) {
    logger.error(error);
    sendError(res, error);
  }
}

openapiController.put('/regex-template-types/{id}', {
  summary: 'Update a Regex template type',
  operationId: 'updateRegexTemplateType',
  requestBody: {
    description: 'Checkmarx exception field updates',
    required: true,
    content: {
      'application/json': {
        schema: regexTemplateTypeUpdateRequestSchema,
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
            data: regexTemplateTypeSchema,
          }),
        },
      },
    },
    400: { $ref: '#/components/responses/errorInvalidInput' },
    404: { $ref: '#/components/responses/errorNotFound' },
  },
  tags: ['Regex Template Type'],
});
export async function updateRegexTemplateType(req: Request, res: Response): Promise<void> {
  try {
    if (!req.user?.isAdmin) {
      throw new UserSafeError('Access denied', 403);
    }

    const { value: input, error } = validateRequest<{
      params: PathParams;
      body: RegexTemplateTypeUpdateRequest;
    }>(req, Type.Object({ params: pathParamsSchema, body: regexTemplateTypeUpdateRequestSchema }));
    if (error) {
      throw new UserSafeError('Invalid input', 400, error);
    }

    const templateType = await repo.findOneTemplateType({
      where: { id: input.params.id },
      attributes: ['id', 'name'],
    });
    await templateType.update({
      name: input.body.name || templateType.name,
    });
    if (req.accepts('html')) {
      res.redirect(`/regex-template-types/${input.params.id}`);
    } else {
      sendSuccess(res, templateType, {
        message: 'Updated regex template type successfully',
      });
    }
  } catch (error) {
    logger.error(error);
    if (req.accepts('html')) {
      res.status(error.httpStatus ?? 500);
      res.render('regex-template-types/_id/index.njk', {
        error,
      });
    } else {
      sendError(res, error);
    }
  }
}

openapiController.delete('/regex-template-types/{id}', {
  summary: 'Delete a Regex template type',
  operationId: 'deleteRegexTemplateType',
  responses: {
    204: { $ref: '#/components/responses/noContent' },
    400: { $ref: '#/components/responses/errorInvalidInput' },
    404: { $ref: '#/components/responses/errorNotFound' },
  },
  tags: ['Regex Template Type'],
});
export async function deleteRegexTemplateType(req: Request, res: Response): Promise<void> {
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

    const templateType = await repo.findOneTemplateType({
      where: { id: input.params.id },
      attributes: ['id', 'name'],
    });
    await templateType.destroy({ force: true });

    if (req.accepts('html')) {
      res.redirect('/regex-template-types');
    } else {
      res.status(204).end();
    }
  } catch (error) {
    logger.error(error);
    sendError(res, error);
  }
}

const router = express.Router();
router.post('/regex-templates', addRegexTemplate);
router.get('/regex-templates', listRegexTemplates);
router.get('/regex-templates/:id', getRegexTemplate);
router.put('/regex-templates/:id', updateRegexTemplate);
router.post('/regex-templates/:id', updateRegexTemplate);
router.delete('/regex-templates/:id', deleteRegexTemplate);
router.post('/regex-templates/:id/delete', deleteRegexTemplate);

router.post('/regex-template-types', addRegexTemplateType);
router.get('/regex-template-types', listRegexTemplateTypes);
router.get('/regex-template-types/:id', getRegexTemplateType);
router.post('/regex-template-types/:id', updateRegexTemplateType);
router.put('/regex-template-types/:id', updateRegexTemplateType);
router.delete('/regex-template-types/:id', deleteRegexTemplateType);
router.post('/regex-template-types/:id/delete', deleteRegexTemplateType);

export default router;
