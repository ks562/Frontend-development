import crypto from 'crypto';

import express from 'express';
import type { Request, Response } from 'express';
import request from 'supertest';

import { Config } from './config';
import { validateGithubWebhook, githubWebhooks, githubWebhooksController } from './githubWebhooks';

describe('Github Webhook Request Validator', () => {
  const validator = validateGithubWebhook('abcdefghijklmnopqrstuvwxyz');

  let webhookRequest: Partial<Request>;
  let webhookResponse: Partial<Response>;
  const testBody = Buffer.from('{"action":"test"}');

  beforeEach(() => {
    webhookRequest = {};
    webhookResponse = {};
  });

  test('valid request signature passes verification', () => {
    webhookRequest.headers = {
      'x-hub-signature-256':
        'sha256=a047de501d805ab8bfa7f3a2f2a4df12818bf0ccd1580ab7568bd503df1f6f84',
    };

    expect(() => {
      validator(webhookRequest as Request, webhookResponse as Response, testBody);
    }).not.toThrow();
  });

  test('missing signature fails verification', () => {
    webhookRequest.headers = {};

    expect(() => {
      validator(webhookRequest as Request, webhookResponse as Response, testBody);
    }).toThrow('Github Webhook is missing signature');
  });

  test('too short signature fails verification', () => {
    webhookRequest.headers = {
      'x-hub-signature-256': 'sha256=a047de501d805ab8bfa7f3a2f2a4df12818bf0ccd1580ab7',
    };

    expect(() => {
      validator(webhookRequest as Request, webhookResponse as Response, testBody);
    }).toThrow('Invalid Github Webhook signature');
  });

  test('invalid signature fails verification', () => {
    webhookRequest.headers = {
      'x-hub-signature-256':
        'sha256=a047de501d805ab8bfa7f3a2f2a4df12818bf0ccd1580ab7568bd503df1f6f90',
    };

    expect(() => {
      validator(webhookRequest as Request, webhookResponse as Response, testBody);
    }).toThrow('Invalid Github Webhook signature');
  });
});

const unitTestWebhookSecret = 'unit-test';
const unitTestHook = jest.fn();
githubWebhooks.on('unit-test', unitTestHook);

function sha256hmac(signingSecret: string, body: any): string {
  const hmac = crypto.createHmac('sha256', signingSecret);
  hmac.update(Buffer.from(JSON.stringify(body)));
  return hmac.digest('hex');
}

function unitTestSign(body: any): string {
  return sha256hmac(unitTestWebhookSecret, body);
}

const app = express();
app.use(
  githubWebhooksController({
    github: {
      org: 'EliLillyCo',
      token: 'unit-test',
      webhookSecret: unitTestWebhookSecret,
      workflowPath: '.github/webhooks/forcedx-cd.yml',
    },
  } as Config)
);
// eslint-disable-next-line @typescript-eslint/no-unused-vars
app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  // Silent error handler for unit tests
  res.status(err.status ?? 500).send();
});

describe('Github Webhook Controller', () => {
  const body = { hello: 'unit test' };

  beforeEach(() => {
    unitTestHook.mockClear();
  });

  test('valid wehook retrieval causes event to be emitted', async () => {
    const res = await request(app)
      .post('/github-webhooks')
      .set('X-Github-Event', 'unit-test')
      .set('X-Github-Delivery', '00001')
      .set('X-Hub-Signature-256', `sha256=${unitTestSign(body)}`)
      .send(body);

    expect(res.status).toBe(200);
    expect(unitTestHook).toHaveBeenCalledWith(body, '00001');
  });

  test('webhook without delivery ID is still handled', async () => {
    const res = await request(app)
      .post('/github-webhooks')
      .set('X-Github-Event', 'unit-test')
      .set('X-Hub-Signature-256', `sha256=${unitTestSign(body)}`)
      .send(body);

    expect(res.status).toBe(200);
    expect(unitTestHook).toHaveBeenCalledWith(body, 'MISSING_ID');
  });

  test('webhook with missing event is rejected', async () => {
    const res = await request(app)
      .post('/github-webhooks')
      .set('X-Github-Delivery', '00001')
      .set('X-Hub-Signature-256', `sha256=${unitTestSign(body)}`)
      .send(body);

    expect(res.status).toBe(400);
    expect(unitTestHook).not.toHaveBeenCalled();
  });

  test('webhook with no signature is rejected', async () => {
    const res = await request(app)
      .post('/github-webhooks')
      .set('X-Github-Event', 'unit-test')
      .set('X-Github-Delivery', '00001')
      .send(body);

    expect(res.status).toBe(403);
    expect(unitTestHook).not.toHaveBeenCalled();
  });

  test('webhook with invalid signature is rejected (length check)', async () => {
    const res = await request(app)
      .post('/github-webhooks')
      .set('X-Github-Event', 'unit-test')
      .set('X-Github-Delivery', '00001')
      .set('X-Hub-Signature-256', `sha256=bad`)
      .send(body);

    expect(res.status).toBe(403);
    expect(unitTestHook).not.toHaveBeenCalled();
  });

  test('webhook with invalid signature is rejected (time safe equal check)', async () => {
    const res = await request(app)
      .post('/github-webhooks')
      .set('X-Github-Event', 'unit-test')
      .set('X-Github-Delivery', '00001')
      .set('X-Hub-Signature-256', `sha256=${sha256hmac('invalid', body)}`)
      .send(body);

    expect(res.status).toBe(403);
    expect(unitTestHook).not.toHaveBeenCalled();
  });
});
