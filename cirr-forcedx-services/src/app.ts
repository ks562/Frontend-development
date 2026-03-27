import dotenv from 'dotenv';

import fs from 'fs/promises';
import http from 'http';
import https from 'https';
import type { Server } from 'net';
import path from 'path';

import bodyParser from 'body-parser';
import express from 'express';
import cookieSession from 'cookie-session';
import nunjucks from 'nunjucks';
import getStatusMessage from 'statuses';

import applicationsController from './applications/controller';
import { setupAuth, ensureAuthenticated } from './auth';
import checkmarxExceptionsController from './checkmarxExceptions/controller';
import codeRepositoriesController from './codeRepositories/controller';
import loadConfig from './config';
import { setupDb } from './db';
import deploymentsController from './deployments/controller';
import environmentsController from './environments/controller';
import exceptionsController from './exceptions/controller';
import flash from './flash';
import { githubWebhooksController } from './githubWebhooks';
import healthcheck from './healthcheck';
import { rootLogger } from './helpers/logger';
import metadataTypesController from './metadataTypes/controller';
import openapi from './openapi';
import permissionsController from './permissions/controller';
import regexTemplatesController from './regexTemplates/controller';
import salesforceAuth from './salesforceAuth';
import workflowCheckerController from './workflowChecker/controller';

dotenv.config();

const logger = rootLogger.child({ module: 'global' });

function unhandledError(err: Error) {
  // err should be an Error according to best practice, but could be
  // something else...
  let message = err.toString();
  if (err.stack) {
    // If available, use the more detailed stack trace
    message = err.stack;
  }
  logger.error(`Unhandled error: ${message}`);
  process.exit(1);
}

openapi
  .setInfo({
    title: 'ForceDX Services API',
    description: 'API services for Force code checks and deployments',
    version: '1.1.0',
  })
  .addServer({
    url: 'https://forcedx.dev.edat.lilly.com',
    description: 'Development environment',
  })
  .addServer({
    url: 'https://forcedx.qa.edat.lilly.com',
    description: 'QA environment',
  })
  .addServer({
    url: 'https://forcedx.edat.lilly.com',
    description: 'Production environment',
  })
  .addParameterComponent('objectId', {
    name: 'id',
    in: 'path',
    description: 'unique identifier of the object',
    required: true,
    schema: {
      type: 'number',
      minimum: 1,
    },
  })
  .addResponseComponent('errorNotFound', {
    description: 'Response given when a resource is not found',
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
          type: 'error',
          message: 'Object "300" not found',
        },
      },
    },
  })
  .addResponseComponent('errorInvalidInput', {
    description: 'Response given when input validation fails',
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
            error: {
              type: 'object',
              properties: {
                errors: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      field: {
                        type: 'string',
                      },
                      error: {
                        type: 'string',
                      },
                    },
                  },
                },
              },
            },
          },
        },
        example: {
          type: 'error',
          message: 'Invalid input',
          error: {
            errors: [
              {
                field: 'name',
                error: 'name is required',
              },
            ],
          },
        },
      },
    },
  })
  .addResponseComponent('noContent', {
    description: 'This request returns an empty response',
  })
  .setExternalDocumentation({
    url: 'https://dot-confluence.lilly.com/display/TOOLS/Salesforce+-+ForceDX',
    description: 'Confluence Documentation',
  });

openapi.addController().get('/openapi.json', {
  summary: 'Get OpenAPI definition',
  operationId: 'getOpenApiDocument',
  tags: ['Meta'],
  responses: {
    200: {
      description: 'OpenAPI definition',
    },
  },
});

async function main(): Promise<void> {
  const config = loadConfig();
  const db = setupDb(config);
  const app = express();

  // For AWS ALB
  app.set('trust proxy', true);

  // Make the AWS environment name available to the view templates
  app.locals.awsEnv = config.awsEnv;

  nunjucks.configure('views', {
    autoescape: true,
    express: app,
    watch: config.nodeEnv === 'development',
  });

  // Routes that use non-standard authentication
  // Healthchecks are unauthenticated
  app.get('/healthcheck', healthcheck);
  // OpenAPI document is unauthenticated
  app.get('/openapi.json', (_req, res) => {
    res.send(openapi.toJSON());
  });
  // Github Webhooks are authenticated using SHA256 HMAC
  app.use(githubWebhooksController(config));

  // Middleware
  app.use(bodyParser.json());
  app.use(bodyParser.urlencoded({ extended: true }));
  app.use(
    cookieSession({
      secret: config.cookieSecret,
      maxAge: 3600000,
      secure: true,
      httpOnly: true,
      signed: true,
    })
  );
  app.use(flash);

  // Auth
  setupAuth(app, config);
  app.use(ensureAuthenticated);
  app.use(salesforceAuth(config));

  // Application routes
  app.use(applicationsController);
  app.use(checkmarxExceptionsController);
  app.use(exceptionsController);
  app.use(metadataTypesController);
  app.use(permissionsController);
  app.use(regexTemplatesController);
  app.use(codeRepositoriesController(config));
  app.use(environmentsController());
  app.use(workflowCheckerController(config));
  app.use(deploymentsController(config, db));
  app.get('/', (req, res) => {
    if (req.accepts('html')) {
      res.render('index.njk');
    } else {
      res.send({
        type: 'success',
        message: `Welcome, ${req.user?.name}!`,
      });
    }
  });

  // Default error handler. This must be the last middleware
  app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
    if (res.headersSent) {
      next(err);
      return;
    }

    const status = err.httpStatus ?? err.status ?? err.statusCode ?? 500;
    const message = getStatusMessage(status);

    if (status >= 500) {
      logger.error(err);
    }

    res.status(status);
    if (req.accepts('html')) {
      res.render('error.njk', {
        err,
        message,
        isDevelopment: config.nodeEnv === 'development',
      });
    } else {
      res.send({
        type: 'error',
        message,
      });
    }
  });

  let server: Server;
  if (config.nodeEnv === 'development') {
    // Setup HTTPS for local development
    server = https.createServer(
      {
        cert: await fs.readFile(path.resolve(__dirname, '../.private/local-dev-cert.pem')),
        key: await fs.readFile(path.resolve(__dirname, '../.private/local-dev-key.pem')),
      },
      app
    );
  } else {
    // HTTPS is terminated at load balancer on AWS/Heroku
    server = http.createServer(app);
  }
  server.listen(config.port, () => {
    logger.info(`App started on port ${config.port}`);
  });
}

process.on('unhandledRejection', unhandledError);

main().catch(unhandledError);
