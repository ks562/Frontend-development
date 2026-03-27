import crypto from 'crypto';
import EventEmitter from 'events';

import bodyParser from 'body-parser';
import express from 'express';
import type { Request, Response, Router } from 'express';

import type { Config } from './config';
import { rootLogger } from './helpers/logger';
import openapi from './openapi';

const logger = rootLogger.child({ module: 'githubWebhooks' });
const openapiController = openapi.addController();

/*
 * EventEmitter that sends events when valid Github Webhooks are
 * received.
 *
 * Event name: Github webhook event
 * Arguments:
 * - Webhook body: Contents of the webhook (object)
 * - Delivery ID: Unique ID of the webhook delivery (string)
 */
class GithubWebhookEmitter extends EventEmitter {}

export const githubWebhooks = new GithubWebhookEmitter();

/* eslint-disable camelcase */
interface PingWebhook {
  hook_id?: number;
  repository?: {
    full_name?: string;
  };
}
/* eslint-disable camelcase */

githubWebhooks.on('ping', (body: PingWebhook, deliveryId: string) => {
  logger.info(
    {
      deliveryId,
      repository: body.repository?.full_name,
      hookId: body.hook_id,
    },
    'Received Github ping webhook'
  );
});

export function validateGithubWebhook(webhookSecret: string) {
  return (req: Request, _res: Response, buf: Buffer) => {
    const providedSignature = req.headers['x-hub-signature-256'];
    if (Array.isArray(providedSignature)) {
      // NOTE: This should never happen.
      // See `http.IncomingMessage.headers` documentation.
      throw new Error('Multiple X-Hub-Signature-256 headers provided');
    }
    if (!providedSignature) {
      throw new Error('Github Webhook is missing signature');
    }

    const hmac = crypto.createHmac('sha256', webhookSecret);
    hmac.update(buf);
    const expectedSignature = `sha256=${hmac.digest('hex')}`;

    // NOTE: Length check MUST be done before `crypto.timeSafeEqual`
    if (providedSignature.length !== expectedSignature.length) {
      throw new Error('Invalid Github Webhook signature');
    }
    if (!crypto.timingSafeEqual(Buffer.from(providedSignature), Buffer.from(expectedSignature))) {
      throw new Error('Invalid Github Webhook signature');
    }
  };
}

export function githubWebhooksController(config: Config): Router {
  const router = express.Router();

  openapiController.post('/github-webhooks', {
    summary: 'Endpoint for receiving Github webhooks',
    description: `Webhook requests are authenticated using SHA256 HMAC using a shared secret.

This service currently processes the following webhooks:

- \`ping\`
- \`workflow_job\`

Other webhook events will be quietly ignored.

See [Github Webhook Events and Payloads][1] for request body formatting.

[1]: https://docs.github.com/en/developers/webhooks-and-events/webhooks/webhook-events-and-payloads
`,
    operationId: 'githubWebhook',
    responses: {
      200: { $ref: '#/components/responses/noContent' },
    },
    tags: ['Github Webhook'],
  });
  router.post(
    '/github-webhooks',
    bodyParser.json({
      verify: validateGithubWebhook(config.github.webhookSecret),
    }),
    (req: Request, res: Response) => {
      try {
        let deliveryId = req.headers['x-github-delivery'] || 'MISSING_ID';
        if (Array.isArray(deliveryId)) {
          // NOTE: This should never happen
          deliveryId = 'MISSING_ID';
        }
        const event = req.headers['x-github-event'];
        if (!event || Array.isArray(event)) {
          res.status(400);
          res.end();
          return;
        }
        const { body } = req;
        githubWebhooks.emit(event, body, deliveryId);
      } catch (err) {
        logger.error(err);
        // We only want to send Github a failure status if we have trouble
        // verifying or reading the request.
      }
      res.end();
    }
  );

  return router;
}
