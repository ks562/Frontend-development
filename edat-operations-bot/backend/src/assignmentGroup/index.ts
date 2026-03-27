/* eslint-disable consistent-return */
/* eslint-disable import/no-cycle */
/* eslint-disable object-shorthand */
import { FastifyPluginAsync } from 'fastify';
import { Static, Type } from '@sinclair/typebox';

export { default as AssignmentGroupDbRepo } from './AssignmentGroupDbRepo';

export type AssignmentGroup = {
  id: number;
  name: string;
  createdAt: Date;
  updatedAt: Date;
};

export interface AssignmentGroupRepo {
  create(name: string): Promise<AssignmentGroup>;
  retrieveAll(pageSize: number, cursor: number): Promise<AssignmentGroup[]>;
  retrieve(id: number): Promise<AssignmentGroup>;
  update(id: number, newName: string): Promise<AssignmentGroup>;
  delete(id: number): Promise<void>;
}

const BodyNameSchema = Type.Object({
  name: Type.String({
    minLength: 1,
    maxLength: 255,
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

type AssignmentGroupRouteOptions = {
  assignmentGroupRepo: AssignmentGroupRepo;
};

function idSchemaValidation(request: any, reply: any) {
  if (request.validationError) {
    if (request.validationError.validation[0].keyword === 'minimum') {
      return reply.code(400).send({
        status: 'fail',
        message: 'Assignment group with an negative ID not found',
      });
    }
    return reply.code(400).send({
      status: 'fail',
      message: 'Assignment group with non-numeric ID not found.',
    });
  }
}

function bodyNameSchemaValidation(request: any, reply: any) {
  if (request.validationError) {
    if (request.validationError.validation[0].keyword === 'minLength') {
      return reply.code(400).send({
        status: 'fail',
        message: 'Assignment group name must have at least 3 characters',
      });
    }
    return reply.code(400).send({
      status: 'fail',
      message: 'Assignment group name should not exceed 255 characters',
    });
  }
}

export const assignmentGroupRoutes: FastifyPluginAsync<AssignmentGroupRouteOptions> = async (
  fastify,
  options
) => {
  const { assignmentGroupRepo } = options;

  fastify.get<{ Querystring: QueryParams }>(
    '/api/assignmentGroups',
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
        const retrievedAssignmentGroups = await assignmentGroupRepo.retrieveAll(pageSize, cursor);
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
            assignmentGroups: retrievedAssignmentGroups,
            pagination: {
              pageSize,
              next: retrievedAssignmentGroups.length < pageSize ? null : cursor + pageSize,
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
    '/api/assignmentGroups/:id',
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
        const assignmentGroup = await assignmentGroupRepo.retrieve(id);
        reply.code(200);
        return {
          status: 'success',
          data: { assignmentGroup },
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
    '/api/assignmentGroups',
    { schema: { body: BodyNameSchema }, attachValidation: true },
    async (request, reply) => {
      try {
        const { name } = request.body;
        bodyNameSchemaValidation(request, reply);
        const assignmentGroup = await assignmentGroupRepo.create(name);
        reply.code(201);
        return {
          status: 'success',
          data: { assignmentGroup },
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
    '/api/assignmentGroups/:id',
    { schema: { params: IdPathParamsSchema, body: BodyNameSchema }, attachValidation: true },
    async (request, reply) => {
      try {
        const { name } = request.body;
        const { id } = request.params;
        if (request.validationError) {
          if (request.validationError.validationContext === 'body') {
            bodyNameSchemaValidation(request, reply);
          }
          idSchemaValidation(request, reply);
        }
        const assignmentGroup = await assignmentGroupRepo.update(id, name);
        reply.code(200);
        return {
          status: 'success',
          data: { assignmentGroup },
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
    '/api/assignmentGroups/:id',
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
        await assignmentGroupRepo.delete(id);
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
