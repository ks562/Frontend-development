/* eslint-disable no-console -- Needed for logger setup errors */

import fs from 'fs';
import path from 'path';
import https from 'https';

import Fastify, { FastifyPluginAsync, FastifyServerOptions } from 'fastify';
import fastifyCors from '@fastify/cors';
import type { Knex } from 'knex';
import Redis from 'ioredis';
import ServiceNow from '@elilillyco/servicenow-client';
import azureAdAuth from './azureAdAuth';
import { loadConfig, NodeEnv } from './config';
import { connectToDb } from './db';
import { platformRoutes, PlatformDbRepo } from './platform';
import { ChannelDbRepo, channelRoutes } from './channel';
import { AssignmentGroupDbRepo, assignmentGroupRoutes } from './assignmentGroup';
import { slackRoutes } from './slack';
import { SlackSessionStoreRedis } from './slack/session';

import MicrosoftGraph from './microsoftgraph';
import { yammerRoutes } from './yammer';
import Yammer from './yammer/yammer';
import OutageNotificationDbRepo from './yammer/OutageNotificationDbRepo';

type ManagementApiOptions = {
  db: Knex;
};
interface FastifyOptions extends FastifyServerOptions {
  https?: https.ServerOptions;
}

const managementApi: FastifyPluginAsync<ManagementApiOptions> = async (fastify, options) => {
  fastify.addHook('preHandler', fastify.auth([fastify.verifyAuthToken]));
  fastify.register(platformRoutes, { platformRepo: new PlatformDbRepo(options.db) });
  fastify.register(channelRoutes, { channelRepo: new ChannelDbRepo(options.db) });
  fastify.register(assignmentGroupRoutes, {
    assignmentGroupRepo: new AssignmentGroupDbRepo(options.db),
  });
};

async function main() {
  const { config, errors: configErrors } = loadConfig();
  if (configErrors.length > 0) {
    configErrors.forEach((message) => {
      console.error(message);
    });
    console.error('Invalid app configuration, see errors above');
    process.exit(1);
  }

  const fastifyOptions: FastifyOptions = {
    logger: {
      level: config.log.level,
      transport:
        config.environment.node === NodeEnv.development ? { target: 'pino-pretty' } : undefined,
    },
    // Needed to get actual client IP address from load balancer
    trustProxy: true,
  };
  if (config.environment.node === NodeEnv.development) {
    fastifyOptions.https = {
      cert: fs.readFileSync(path.resolve(__dirname, '../../.private/local-dev-cert.pem')),
      key: fs.readFileSync(path.resolve(__dirname, '../../.private/local-dev-key.pem')),
    };
  }
  const fastify = Fastify(fastifyOptions);

  fastify.get('/api/healthcheck', () =>
    Promise.resolve({
      status: 'success',
      data: {},
    })
  );

  const db = await connectToDb(config.database.url, config.environment.node);
  const redis = new Redis(config.redis.url);
  const snow = new ServiceNow({
    baseUrl: config.serviceNow.baseUrl,
    username: config.serviceNow.username,
    password: config.serviceNow.password,
    clientId: config.serviceNow.clientId,
    clientSecret: config.serviceNow.clientSecret,
    timeout: config.serviceNow.timeout,
  });
  const msGraph = new MicrosoftGraph(config.microsoftGraph);
  const channel = new ChannelDbRepo(db);

  const redisCheckInterval = setInterval(() => {
    redis
      .ping()
      .then(() => {
        fastify.log.info('REDIS CONNECTED SUCCESSFULLY');
        clearInterval(redisCheckInterval);
      })
      .catch((err) => {
        fastify.log.error({ err }, 'REDIS CONNECTION TEST FAILED');
      });
  }, 10000);

  fastify.register(fastifyCors, {
    origin: [
      // TODO Environment variable?
      'https://localhost:3001',
      'https://ops-bot.dev.edat.lilly.com',
      'https://ops-bot.qa.edat.lilly.com',
      'https://ops-bot.edat.lilly.com',
    ],
  });

  fastify.register(slackRoutes, {
    slack: config.slack,
    serviceNow: snow,
    sessionStore: new SlackSessionStoreRedis(redis),
    microsoftGraph: msGraph,
    catalogItemId: config.serviceNow.catalogItemId,
    environment: config.environment.aws,
    channelRepo: channel,
  });
  fastify.register(azureAdAuth, {
    appRegistration: config.azureAd,
    domainName: config.environment.domainName,
  });
  fastify.register(managementApi, { db });
  fastify.register(yammerRoutes, {
    yammer: config.yammer,
    domainName: config.environment.domainName,
    yammerClient: new Yammer(config.yammer),
    outageNotificationRepo: new OutageNotificationDbRepo(db),
  });

  try {
    await fastify.listen({ port: 3000, host: '::' });
  } catch (err) {
    fastify.log.fatal(err);
    process.exit(1);
  }
}

function unhandledError(err: Error) {
  // err should be an Error according to best practice, but could be
  // something else...
  let message = err.toString();
  if (err.stack) {
    // If available, use the more detailed stack trace
    message = err.stack;
  }
  console.error(`Unhandled error: ${message}`);
  process.exit(1);
}

process.on('unhandledRejection', unhandledError);

main().catch(unhandledError);
