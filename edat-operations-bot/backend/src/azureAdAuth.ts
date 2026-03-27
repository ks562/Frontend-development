import { FastifyPluginAsync, FastifyRequest } from 'fastify';
import fastifyAuth, { FastifyAuthFunction } from '@fastify/auth';
import fastifyFormBody from '@fastify/formbody';
import fastifyPlugin from 'fastify-plugin';
import * as jose from 'jose';
import * as msal from '@azure/msal-node';
import { Static, Type } from '@sinclair/typebox';

export const azureAdConfigSchema = Type.Object({
  tenant: Type.String({
    default: '18a59a81-eea8-4c30-948a-d8824cdc2580',
  }),
  scopes: Type.String({
    default: 'openid email profile api://39b64b04-e385-4232-a4e2-604367e2d849/.default',
  }),
  clientId: Type.String({
    minLength: 10,
  }),
  clientSecret: Type.String({
    minLength: 10,
  }),
});

export type AzureAdConfig = Static<typeof azureAdConfigSchema>;

const azureAdCallbackSchema = Type.Object({
  code: Type.String(),
});

type AzureAdCallback = Static<typeof azureAdCallbackSchema>;

export type AzureAdAuthOptions = {
  appRegistration: AzureAdConfig;
  domainName: string;
};

const azureAdAuth: FastifyPluginAsync<AzureAdAuthOptions> = async (fastify, options) => {
  const { clientId, clientSecret, scopes, tenant } = options.appRegistration;
  const oauthRedirectUri = `https://${options.domainName}/auth/callback`;
  const oauthScopes = scopes.split(/\s+/);
  const msalApp = new msal.ConfidentialClientApplication({
    auth: {
      authority: `https://login.microsoftonline.com/${tenant}`,
      clientId,
      clientSecret,
      knownAuthorities: ['login.microsoftonline.com'],
    },
  });
  const msJwks = jose.createRemoteJWKSet(
    new URL(`https://login.microsoftonline.com/${tenant}/discovery/v2.0/keys`)
  );

  fastify.register(fastifyFormBody);

  fastify.get('/auth/login', async (_request, reply) => {
    try {
      const authUrl = await msalApp.getAuthCodeUrl({
        scopes: oauthScopes,
        redirectUri: oauthRedirectUri,
        responseMode: msal.ResponseMode.FORM_POST,
      });
      return reply.redirect(authUrl);
    } catch (err) {
      fastify.log.error({ err });
      reply.code(500);
      return {
        status: 'fail',
        message: 'Failed to redirect to Azure AD authentication',
      };
    }
  });

  fastify.post<{ Body: AzureAdCallback }>(
    '/auth/callback',
    {
      schema: {
        body: azureAdCallbackSchema,
      },
      attachValidation: true,
    },
    async (request, reply) => {
      try {
        if (request.validationError) {
          reply.code(400);
          return {
            status: 'fail',
            message: 'Invalid request from Azure AD authentication',
          };
        }

        const authRes = await msalApp.acquireTokenByCode({
          code: request.body.code,
          redirectUri: oauthRedirectUri,
          scopes: oauthScopes,
        });
        if (!authRes) {
          reply.code(401);
          return {
            status: 'fail',
            message: 'Authentication failed',
          };
        }

        return {
          status: 'success',
          data: {
            token: authRes.idToken,
          },
        };
      } catch (err) {
        reply.code(500);
        return {
          status: 'fail',
          message: 'There was a problem with Azure AD authentication',
        };
      }
    }
  );

  fastify.decorate('verifyAuthToken', async (request: FastifyRequest) => {
    const authorizationHeader = request.headers.authorization;
    if (!authorizationHeader) {
      throw new Error('Missing Authorization header');
    }

    const match = authorizationHeader.match(/^Bearer\s+(.*)/);
    if (!match) {
      throw new Error('Malformed Authorization header');
    }

    const token = match[1];
    try {
      await jose.jwtVerify(token, msJwks, {
        issuer: `https://login.microsoftonline.com/${tenant}/v2.0`,
        audience: clientId,
      });
    } catch (err) {
      fastify.log.error({ err }, 'Invalid bearer JWT');
      throw new Error('Invalid Authorization');
    }
  });

  fastify.register(fastifyAuth);
};

export default fastifyPlugin(azureAdAuth);

declare module 'fastify' {
  interface FastifyInstance {
    verifyAuthToken: FastifyAuthFunction;
  }
}
