import axios from 'axios';
import { FastifyPluginAsync } from 'fastify';
import { Static, Type } from '@sinclair/typebox';
import Yammer, { YammerConfig } from './yammer';

enum IssueType {
  Outage = 'Outage',
  ServiceDegredation = 'Service Degredation',
}

enum ImpactType {
  KnownImpact = 'Known Impact',
  UnknownImpact = 'Unknown Impact',
}

const outageNotificationSchema = Type.Object({
  impactType: Type.Enum(ImpactType),
  impactedTool: Type.String({
    minLength: 3,
    maxLength: 255,
  }),
  titleText: Type.String({
    minLength: 3,
    maxLength: 255,
  }),
  typeOfIssue: Type.Enum(IssueType),
  vendorLink: Type.String({
    minLength: 3,
  }),
  bodyText: Type.String({
    minLength: 3,
  }),
});

export type OutageNotificationCreateRequest = Static<typeof outageNotificationSchema>;

export interface OutageNotification {
  id: number;
  impactType: string;
  impactedTool: string;
  titleText: string;
  typeOfIssue: string;
  vendorLink: string;
  bodyText: string;
  status: string;
  yammerPostId: number;
  createdAt: Date;
  updatedAt: Date;
}
export interface OutageNotificationRepo {
  create(
    outageNotification: OutageNotificationCreateRequest,
    yammerPostId: number
  ): Promise<OutageNotification>;
}

type YammerRouteOptions = {
  yammer: YammerConfig;
  domainName: string;
  yammerClient: Yammer;
  outageNotificationRepo: OutageNotificationRepo;
};

const yammerAuthCallbackSchema = Type.Object({
  code: Type.Optional(Type.String()),
  error: Type.Optional(Type.String()),
  error_description: Type.Optional(Type.String()),
});
type YammerAuthCallback = Static<typeof yammerAuthCallbackSchema>;

// See https://docs.microsoft.com/en-us/rest/api/yammer/oauth-2 for additional fields.
type YammerAccessTokenResponse = {
  access_token: {
    expires_at: string | number | null;
    token: string;
  };
};

function outageNotificationSchemaValidation(request: any, reply: any) {
  if (request.validationError) {
    if (request.validationError.validation[0].keyword === 'minLength') {
      if (request.validationError.validation[0].instancePath === '/titleText') {
        reply.code(400).send({
          status: 'fail',
          message: `Outage Notification Title ${request.validationError.validation[0].message}`,
        });
      } else if (request.validationError.validation[0].instancePath === '/impactedTool') {
        reply.code(400).send({
          status: 'fail',
          message: `Outage Notification Impacted Tool ${request.validationError.validation[0].message}`,
        });
      } else if (request.validationError.validation[0].instancePath === '/vendorLink') {
        reply.code(400).send({
          status: 'fail',
          message: `Outage Notification Vendor Link ${request.validationError.validation[0].message}`,
        });
      } else if (request.validationError.validation[0].instancePath === '/bodyText') {
        reply.code(400).send({
          status: 'fail',
          message: `Outage Notification Body ${request.validationError.validation[0].message}`,
        });
      }
    } else if (request.validationError.validation[0].keyword === 'maxLength') {
      if (request.validationError.validation[0].instancePath === '/titleText') {
        reply.code(400).send({
          status: 'fail',
          message: `Outage Notification Title ${request.validationError.validation[0].message}`,
        });
      } else if (request.validationError.validation[0].instancePath === '/impactedTool') {
        reply.code(400).send({
          status: 'fail',
          message: `Outage Notification Impacted Tool ${request.validationError.validation[0].message}`,
        });
      }
    } else {
      reply.code(400).send({
        status: 'fail',
        message: 'Unexcpected input for outage notification fields',
      });
    }
  }
}

export const yammerRoutes: FastifyPluginAsync<YammerRouteOptions> = async (fastify, options) => {
  const yammerOauthRedirectUri = `https://${options.domainName}/api/yammer/callback`;
  const { yammerClient, outageNotificationRepo } = options;
  fastify.get('/api/yammer/login', async (_request, reply) => {
    // TODO Should we make the yammer URL an environment variable
    const authorizationUrl = new URL('https://www.yammer.com/oauth2/authorize');
    authorizationUrl.searchParams.set('client_id', options.yammer.clientId);
    authorizationUrl.searchParams.set('response_type', 'code');
    authorizationUrl.searchParams.set('redirect_uri', yammerOauthRedirectUri);
    reply.redirect(authorizationUrl.toString());
  });

  fastify.post<{
    Body: OutageNotificationCreateRequest;
  }>(
    '/api/outage_notification',
    { schema: { body: outageNotificationSchema }, attachValidation: true },
    async (request, reply) => {
      try {
        const yammerPost = request.body;
        outageNotificationSchemaValidation(request, reply);
        if (request.validationError) {
          return;
        }
        const message1 = `${yammerPost.impactedTool} - ${yammerPost.typeOfIssue} - ${yammerPost.impactType}<br/>`;
        const message2 = `${yammerPost.titleText}<br/><br/>`;
        const message3 = `${yammerPost.impactedTool} is currently experiencing an ${yammerPost.typeOfIssue} and the Enterprise DevOps, Automation & Tools (EDAT) team is aware and engaged with the vendor.  Further updates will be posted as well learn, specifically around availability timeline.<br/><br/>`;
        let message4 = `You can follow the latest updates from the vendor, by clicking the link <a href="${yammerPost.vendorLink}">here</a><br/><br/>`;
        let message5 = `${yammerPost.bodyText}<br/><br/>`;
        const message6 = `Thanks EDAT`;
        if (yammerPost.vendorLink === '') {
          message4 = '';
        }
        if (yammerPost.bodyText === '') {
          message5 = '';
        }
        const message = message1 + message2 + message3 + message4 + message5 + message6;
        const messageId = await yammerClient.postMessageToGroup(
          109940441088,
          message,
          yammerPost.titleText,
          'announcement'
        );

        const outageNotification = await outageNotificationRepo.create(yammerPost, messageId);

        reply.send({
          status: 'success',
          message: 'Yammer post message successful',
          data: {
            outageNotification,
          },
        });
      } catch (err) {
        fastify.log.error({ err }, 'Yammer post message failed');
        reply.status(500);
        reply.send({
          status: 'fail',
          message: 'Failed to post outage notification to Yammer',
        });
      }
    }
  );

  fastify.get<{
    Querystring: YammerAuthCallback;
  }>(
    '/api/yammer/callback',
    {
      schema: {
        querystring: yammerAuthCallbackSchema,
      },
    },
    async (request, reply) => {
      if (request.query.code) {
        // TODO Should we make the yammer URL an environment variable
        try {
          const res = await axios.post<YammerAccessTokenResponse>(
            'https://www.yammer.com/oauth2/access_token',
            new URLSearchParams({
              client_id: options.yammer.clientId,
              client_secret: options.yammer.clientSecret,
              code: request.query.code,
              grant_type: 'authorization_code',
            })
          );
          fastify.log.debug(res.data, 'Yammer access token received');
          const { token: accessToken, expires_at: expiresAt } = res.data.access_token;
          return {
            status: 'success',
            message: 'Yammer authentication successful',
            data: {
              accessToken,
              expiresAt,
            },
          };
        } catch (err) {
          if (err.response) {
            fastify.log.error(
              { data: err.response.data },
              'Authentication code exchange with Yammer failed'
            );
          }
          reply.status(500);
          return {
            status: 'fail',
            message: 'Authentication code exchange with Yammer failed',
          };
        }
      } else if (request.query.error) {
        fastify.log.warn(
          {
            error: request.query.error,
            error_description: request.query.error_description,
          },
          'Authentication with Yammer failed'
        );
        reply.status(401);
        return {
          status: 'fail',
          message: 'Authentication with Yammer failed',
        };
      } else {
        fastify.log.error('Received invalid OAuth callback from Yammer');
        reply.status(401);
        return {
          status: 'fail',
          message: 'There was a problem processing your Yammer authorization',
        };
      }
    }
  );
};
