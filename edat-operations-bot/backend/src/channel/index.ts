/* eslint-disable consistent-return */
/* eslint-disable object-shorthand */
import { FastifyPluginAsync } from 'fastify';
import { Static, Type } from '@sinclair/typebox';

export { default as ChannelDbRepo } from './ChannelDbRepo';

export type Channel = {
  id: number;
  channelId: string;
  name: string;
  assignmentGroupId: number | null;
  createdAt: Date;
  updatedAt: Date;
};

export interface ChannelRepo {
  create(channelId: string, name: string, assignmengGroupId: number): Promise<Channel>;
  retrieveAll(pageSize: number, cursor: number): Promise<Channel[]>;
  retrieve(id: number): Promise<Channel>;
  retrieveAssignmentGroupByChannelId(channelId: string): Promise<string>;
  update(
    id: number,
    newChannelId: string,
    newName: string,
    newAssignmentGroupId: number
  ): Promise<Channel>;
  delete(id: number): Promise<void>;
}

const BodySchema = Type.Object({
  channelId: Type.String({}),
  name: Type.String({
    minLength: 1,
    maxLength: 255,
  }),
  assignmentGroupId: Type.Integer({
    minimum: 0,
  }),
});

type Body = Static<typeof BodySchema>;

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

type ChannelRouteOptions = {
  channelRepo: ChannelRepo;
};

function idSchemaValidation(request: any, reply: any) {
  if (request.validationError) {
    if (request.validationError.validation[0].keyword === 'minimum') {
      return reply.code(400).send({
        status: 'fail',
        message: 'Channel with an negative ID not found',
      });
    }
    return reply.code(400).send({
      status: 'fail',
      message: 'Channel with non-numeric ID not found.',
    });
  }
}

function bodyNameSchemaValidation(request: any, reply: any) {
  if (request.validationError) {
    if (request.validationError.validation[0].keyword === 'minLength') {
      return reply.code(400).send({
        status: 'fail',
        message: 'Channel name must have at least 3 characters',
      });
    }
    return reply.code(400).send({
      status: 'fail',
      message: 'Channel name should not exceed 255 characters',
    });
  }
}

export const channelRoutes: FastifyPluginAsync<ChannelRouteOptions> = async (fastify, options) => {
  const { channelRepo } = options;

  fastify.get<{ Querystring: QueryParams }>(
    '/api/channels',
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
        const retrievedChannels = await channelRepo.retrieveAll(pageSize, cursor);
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
            channels: retrievedChannels,
            pagination: {
              pageSize,
              next: retrievedChannels.length < pageSize ? null : cursor + pageSize,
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
    '/api/channels/:id',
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
        const channel = await channelRepo.retrieve(id);
        reply.code(200);
        return {
          status: 'success',
          data: { channel },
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

  fastify.post<{ Body: Body; Params: IdPathParams }>(
    '/api/channels',
    { schema: { body: BodySchema }, attachValidation: true },
    async (request, reply) => {
      try {
        const { channelId, name, assignmentGroupId } = request.body;
        bodyNameSchemaValidation(request, reply);
        const channel = await channelRepo.create(channelId, name, assignmentGroupId);
        reply.code(201);
        return {
          status: 'success',
          data: { channel },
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

  fastify.put<{ Body: Body; Params: IdPathParams }>(
    '/api/channels/:id',
    { schema: { params: IdPathParamsSchema, body: BodySchema }, attachValidation: true },
    async (request, reply) => {
      try {
        const { channelId, name, assignmentGroupId } = request.body;
        const { id } = request.params;
        if (request.validationError) {
          if (request.validationError.validationContext === 'body') {
            bodyNameSchemaValidation(request, reply);
          }
          idSchemaValidation(request, reply);
        }
        const channel = await channelRepo.update(id, channelId, name, assignmentGroupId);
        reply.code(200);
        return {
          status: 'success',
          data: { channel },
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
    '/api/channels/:id',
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
        await channelRepo.delete(id);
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
