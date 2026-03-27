import { URL } from 'url';

import type { Express, Request, Response, NextFunction } from 'express';
import * as jose from 'jose';
import * as msal from '@azure/msal-node';

import type { Config } from './config';
import { UserSafeError } from './helpers/errors';
import { rootLogger } from './helpers/logger';
import { sendError } from './helpers/responseHelper';
import { User, UserDbRepo } from './users';

const logger = rootLogger.child({ module: 'auth' });

interface MicrosoftIdTokenBody {
  oid: string;
  email?: string;
  name?: string;
  roles?: string[];
}

interface MicrosoftUserAccessTokenBody {
  aud: string;
  iss: string;
  name: string;
  oid: string;
  preferred_username: string; // Set to email address
  scp: string;
  sub: string;
  uid: string; // System ID
  employee_id: string; // Global ID
}

function parseJwtBody<T>(jwt: string): T | null {
  const parts = jwt.split('.');
  if (parts.length !== 3) {
    return null;
  }
  const encodedBody = parts[1];
  const body = Buffer.from(encodedBody, 'base64').toString();
  return JSON.parse(body);
}

export function setupAuth(app: Express, config: Config) {
  const { clientId, clientSecret, scopes, tenant } = config.azureAd;
  const userRepo = new UserDbRepo();

  const oauthRedirectUri = `https://${config.domainName}/auth/callback`;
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

  app.get('/auth/login', async (_req: Request, res: Response) => {
    try {
      const authUrl = await msalApp.getAuthCodeUrl({
        scopes: oauthScopes,
        redirectUri: oauthRedirectUri,
        responseMode: msal.ResponseMode.FORM_POST,
      });
      res.redirect(authUrl);
    } catch (err) {
      logger.error(err);
      sendError(res, err);
    }
  });

  app.post('/auth/callback', async (req: Request, res: Response) => {
    try {
      const authRes = await msalApp.acquireTokenByCode({
        code: req.body.code,
        redirectUri: oauthRedirectUri,
        scopes: oauthScopes,
      });
      if (!authRes) {
        throw new UserSafeError('Authentication failed', 401);
      }

      const { accessToken, idToken } = authRes;
      const idTokenClaims = authRes.idTokenClaims as MicrosoftIdTokenBody;
      const accessTokenClaims = parseJwtBody<MicrosoftUserAccessTokenBody>(accessToken);
      if (!accessTokenClaims) {
        throw new UserSafeError('Malformed Microsoft access token', 401);
      }

      const user = await userRepo.registerOrUpdate({
        id: idTokenClaims.oid,
        name: idTokenClaims.name || idTokenClaims.oid,
        email: idTokenClaims.email,
        systemId: accessTokenClaims?.uid,
        globalId: accessTokenClaims?.employee_id,
        roles: idTokenClaims.roles ?? [],
      });

      req.session.userId = user.id;
      res.cookie('idToken', idToken, {
        httpOnly: true,
        maxAge: 60 * 60 * 1000,
        secure: true,
        sameSite: true,
      });

      // TODO redirect to originally requested page if possible
      res.redirect('/');
    } catch (err) {
      logger.error(err);
      sendError(res, err);
    }
  });

  app.get('/auth/logout', async (req, res) => {
    if (req.user) {
      delete req.session.userId;
      res.clearCookie('idToken');
    }

    if (req.accepts('html')) {
      res.render('auth/logout.njk');
    } else {
      res.send({
        type: 'success',
        message: 'Logged out',
      });
    }
  });

  async function verifyAuthorizationHeader(
    authorizationHeader: string
  ): Promise<MicrosoftIdTokenBody> {
    const match = authorizationHeader.match(/^Bearer\s+(.*)/);
    if (!match) {
      throw new UserSafeError('Malformed Authorization header', 400);
    }

    const token = match[1];
    try {
      const { payload } = await jose.jwtVerify(token, msJwks, {
        issuer: `https://login.microsoftonline.com/${tenant}/v2.0`,
        audience: clientId,
      });
      return payload as unknown as MicrosoftIdTokenBody;
    } catch (err) {
      logger.error({ err }, 'Invalid bearer JWT');
      throw new UserSafeError('Invalid Authorization', 401);
    }
  }

  app.use(async (req: Request, res: Response, next: NextFunction) => {
    try {
      let user: User | undefined;

      if (req.headers.authorization) {
        const idTokenClaims = await verifyAuthorizationHeader(req.headers.authorization);
        user = await userRepo.registerOrUpdate({
          id: idTokenClaims.oid,
          name: idTokenClaims.name || idTokenClaims.oid,
          email: idTokenClaims.email,
          roles: idTokenClaims.roles ?? [],
        });
      } else if (req.session.userId) {
        user = await userRepo.retrieve(req.session.userId);
      }

      if (user) {
        req.user = user;
        // Make `user` available to templates without needing to pass it
        // to `res.render()`.
        res.locals.user = user;
      }

      next();
    } catch (err) {
      logger.error(err);
      sendError(res, err);
    }
  });
}

export function ensureAuthenticated(req: Request, res: Response, next: NextFunction) {
  if (req.user) {
    next();
  } else if (req.accepts('html')) {
    res.redirect('/auth/login');
  } else {
    sendError(res, new UserSafeError('Authentication required', 401));
  }
}
