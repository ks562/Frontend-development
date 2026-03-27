import { Request, Response } from 'express';

import { sendSuccess } from './helpers/responseHelper';
import openapi from './openapi';

openapi.addController().get('/healthcheck', {
  summary: 'Check if server is accepting requests',
  description: 'This unauthenticated route returns HTTP 200 when the server is accepting requests.',
  operationId: 'healthcheck',
  responses: {
    200: {
      description: 'Response when cirr-forcedx-services is up and running.',
      content: {
        'application/json': {
          schema: {
            type: 'object',
            properties: {
              type: {
                type: 'string',
              },
              message: {
                type: 'string',
              },
            },
          },
          example: {
            type: 'success',
            message: 'success',
          },
        },
      },
    },
  },
  security: [],
  tags: ['Meta'],
});

export default function healthcheck(_req: Request, res: Response) {
  sendSuccess(res, {});
}
