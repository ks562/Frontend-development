/* eslint-disable consistent-return */
/* eslint-disable object-shorthand */
import { FastifyPluginAsync } from 'fastify';
import { Static, Type } from '@sinclair/typebox';

export { default as PlatformDbRepo } from './PlatformDbRepo';

export type Platform = {
  id: number;
  name: string;
  assignmentGroupId: number | null;
  createdAt: Date;
  updatedAt: Date;
};

export interface PlatformRepo {
  create(platformName: string, assignmentGroupId: number): Promise<Platform>;
  retrieveAll(pageSize: number, cursor: number): Promise<Platform[]>;
  retrieve(id: number): Promise<Platform>;
  update(id: number, newName: string, newAssignmentGroupId: number): Promise<Platform>;
  delete(id: number): Promise<void>;
}

const BodyNameSchema = Type.Object({
  name: Type.String({
    minLength: 1,
    maxLength: 255,
  }),
  assignmentGroupId: Type.Integer({
    minimum: 0,
  }),
});

type BodyName = Static<typeof BodyNameSchema>;

const IdPathParamsSchema = Type.Object({
  id: Type.Integer({
    minimum: 0,
  }),
});
type IdPathParams = Static<typeof IdPathParamsSchema>;

const queryParamsSchema = Type.Object({
  pageSize: Type.Integer({
    default: 25,
  }),
  cursor: Type.Integer({
    default: 0,
  }),
});
type QueryParams = Static<typeof queryParamsSchema>;

type PlatformRouteOptions = {
  platformRepo: PlatformRepo;
};

function idSchemaValidation(request: any, reply: any) {
  if (request.validationError) {
    if (request.validationError.validation[0].keyword === 'minimum') {
      return reply.code(400).send({
        status: 'fail',
        message: 'Platform with an negative ID not found',
      });
    }
    return reply.code(400).send({
      status: 'fail',
      message: 'Platform with non-numeric ID not found.',
    });
  }
}

function bodyNameSchemaValidation(request: any, reply: any) {
  if (request.validationError) {
    if (request.validationError.validation[0].keyword === 'minLength') {
      return reply.code(400).send({
        status: 'fail',
        message: 'Platform name must have at least 3 characters',
      });
    }
    return reply.code(400).send({
      status: 'fail',
      message: 'Platform name should not exceed 255 characters',
    });
  }
}

export const platformRoutes: FastifyPluginAsync<PlatformRouteOptions> = async (
  fastify,
  options
) => {
  const { platformRepo } = options;

  fastify.get<{ Querystring: QueryParams }>(
    '/api/platforms',
    {
      schema: {
        querystring: queryParamsSchema,
      },
      attachValidation: true,
    },
    async (request, reply) => {
      try {
        const { pageSize, cursor } = request.query;
        if (request.validationError) {
          return reply.code(400).send({
            status: 'fail',
            message: 'Pagination input is invalid',
          });
        }
        let previousPage;
        const retrievedPlatforms = await platformRepo.retrieveAll(pageSize, cursor);
        if (cursor === 0) {
          previousPage = null;
        } else if (cursor - pageSize < 0) {
          previousPage = 0;
        } else {
          previousPage = cursor - pageSize;
        }

        return {
          status: 'success',
          data: {
            platforms: retrievedPlatforms,
            pagination: {
              pageSize,
              next: retrievedPlatforms.length < pageSize ? null : cursor + pageSize,
              previous: previousPage,
            },
          },
        };
      } catch (err) {
        reply.code(404);
        return {
          status: 'fail',
          message: err.message,
        };
      }
    }
  );

  fastify.get<{ Params: IdPathParams }>(
    '/api/platforms/:id',
    {
      schema: {
        params: IdPathParamsSchema,
      },
      attachValidation: true,
    },
    async (request, reply) => {
      try {
        const { id } = request.params;
        idSchemaValidation(request, reply);
        const platform = await platformRepo.retrieve(id);
        reply.code(200);
        return {
          status: 'success',
          data: { platform },
        };
      } catch (err) {
        reply.code(404);
        return {
          status: 'fail',
          message: err.message,
        };
      }
    }
  );

  fastify.post<{ Body: BodyName }>(
    '/api/platforms',
    { schema: { body: BodyNameSchema }, attachValidation: true },
    async (request, reply) => {
      try {
        const { name, assignmentGroupId } = request.body;
        bodyNameSchemaValidation(request, reply);
        const platform = await platformRepo.create(name, assignmentGroupId);
        reply.code(201);
        return {
          status: 'success',
          data: { platform },
        };
      } catch (err) {
        reply.code(404);
        return {
          status: 'fail',
          message: err.message,
        };
      }
    }
  );

  fastify.put<{ Body: BodyName; Params: IdPathParams }>(
    '/api/platforms/:id',
    { schema: { params: IdPathParamsSchema, body: BodyNameSchema }, attachValidation: true },
    async (request, reply) => {
      try {
        const { name, assignmentGroupId } = request.body;
        const { id } = request.params;
        if (request.validationError) {
          if (request.validationError.validationContext === 'body') {
            bodyNameSchemaValidation(request, reply);
          }
          idSchemaValidation(request, reply);
        }
        const platform = await platformRepo.update(id, name, assignmentGroupId);
        reply.code(200);
        return {
          status: 'success',
          data: { platform },
        };
      } catch (err) {
        reply.code(404);
        return {
          status: 'fail',
          message: err.message,
        };
      }
    }
  );

  fastify.delete<{ Params: IdPathParams }>(
    '/api/platforms/:id',
    {
      schema: {
        params: IdPathParamsSchema,
      },
      attachValidation: true,
    },
    async (request, reply) => {
      try {
        const { id } = request.params;
        idSchemaValidation(request, reply);
        await platformRepo.delete(id);
        reply.code(200);
        return {
          status: 'success',
        };
      } catch (err) {
        reply.code(404);
        return {
          status: 'fail',
          message: err.message,
        };
      }
    }
  );
};
