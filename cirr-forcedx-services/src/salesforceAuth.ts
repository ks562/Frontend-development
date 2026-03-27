/*
 * Salesforce authentication handler.
 *
 * Salesforce requires non-admin users to approve connected apps before
 * we can use their username for the app deployer. This controller
 * provides a way for users to do this.
 *
 * Uses [OAuth 2.0 Web Server Flow for Web App Integration][1].
 *
 * [1]: https://help.salesforce.com/s/articleView?id=sf.remoteaccess_oauth_web_server_flow.htm&type=5
 */

import { URL, URLSearchParams } from 'url';

import axios, { AxiosResponse } from 'axios';
import express, { Request, Response, Router } from 'express';

import type { Config } from './config';
import EnvironmentDbRepo from './environments/repo';
import { UserSafeError } from './helpers/errors';
import { rootLogger } from './helpers/logger';
import { sendError, sendSuccess } from './helpers/responseHelper';

const logger = rootLogger.child({ module: 'salesforceAuth' });
const DEFAULT_SALESFORCE_LOGIN_URL = 'https://login.salesforce.com';

interface OauthErrorResponse {
  error: string;
  error_description: string;
}

function formatErrorResponse(response: AxiosResponse<OauthErrorResponse>): string {
  const status = response.status || 500;
  const errorCode = response.data.error || 'internal_error';
  const description = response.data.error_description || 'Internal Error';
  return `[HTTP ${status}] ${errorCode}: ${description}`;
}

export default function makeController(config: Config): Router {
  const router = express.Router();
  const environmentRepo = new EnvironmentDbRepo();
  const callbackUrl = new URL('/auth/salesforce/callback', `https://${config.domainName}`);

  router.get('/auth/salesforce/:name/login', async (req: Request, res: Response) => {
    try {
      const environmentName = req.params.name;
      if (!environmentName) {
        throw new UserSafeError('Invalid Salesforce environment name in path', 400);
      }

      const environment = await environmentRepo.retrieveWithCredentials(environmentName);
      req.session.environmentName = environment.name;
      const loginUrl = environment.loginUrl ?? DEFAULT_SALESFORCE_LOGIN_URL;
      req.session.loginUrl = loginUrl;

      const authorizeUrl = new URL('/services/oauth2/authorize', loginUrl);
      const queryParams = authorizeUrl.searchParams;
      queryParams.set('client_id', environment.credentials.clientId);
      queryParams.set('redirect_uri', callbackUrl.toString());
      queryParams.set('response_type', 'code');
      // TODO state
      res.redirect(authorizeUrl.toString());
    } catch (err) {
      logger.error(err);
      sendError(res, err);
    }
  });

  router.get('/auth/salesforce/callback', async (req: Request, res: Response) => {
    try {
      const { code } = req.query;
      if (!code) {
        throw new UserSafeError('Salesforce did not send authorization code');
      }

      // TODO check state

      const { environmentName } = req.session;
      if (!environmentName) {
        throw new UserSafeError('Session is missing Salesforce envrionment', 400);
      }
      const environment = await environmentRepo.retrieveWithCredentials(environmentName);

      const loginUrl = req.session.loginUrl ?? DEFAULT_SALESFORCE_LOGIN_URL;
      const tokenUrl = new URL('/services/oauth2/token', loginUrl);
      try {
        await axios.post(
          tokenUrl.toString(),
          new URLSearchParams({
            grant_type: 'authorization_code',
            code: code as string,
            client_id: environment.credentials.clientId,
            client_secret: environment.credentials.clientSecret,
            redirect_uri: callbackUrl.toString(),
          })
        );
        // No need to do anything with the returned token. This flow is
        // only used for users to approve the connected app for
        // deployments.
        logger.info(`Environment registration successful: ${environment.name}`);
      } catch (err) {
        if (err.response) {
          logger.error(formatErrorResponse(err.response));
          throw new UserSafeError('Salesforce OAuth failed');
        } else if (err.request) {
          logger.error('Salesforce OAuth timed out');
          throw new UserSafeError('Salesforce OAuth failed');
        } else {
          logger.error(err);
          throw new UserSafeError('Salesforce OAuth request failed');
        }
      }

      // Clean up session
      delete req.session.environmentName;
      delete req.session.loginUrl;

      if (req.accepts('html')) {
        req.flash('Salesforce environment authentication successful!', 'success');
        res.redirect(`/environments/${environment.name}`);
      } else {
        sendSuccess(res, {}, { message: 'Salesforce environment authentication successful' });
      }
    } catch (err) {
      logger.error(err);
      sendError(res, err);
    }
  });

  return router;
}
