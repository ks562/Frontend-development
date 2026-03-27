import crypto from 'crypto';
import https from 'https';

import axios from 'axios';

import { rootLogger } from '../helpers/logger';

const logger = rootLogger.child({ module: 'simulate-github-webhook' });

function sha256hmac(secret: string, content: string) {
  const hmac = crypto.createHmac('sha256', secret);
  hmac.update(content);
  return hmac.digest('hex');
}

class GithubWebhookSimulator {
  private readonly url: string;
  private readonly secret: string;

  constructor(url: string, secret: string) {
    this.url = url;
    this.secret = secret;
  }

  async sendWebhook(event: string, body: any): Promise<void> {
    const encodedBody = JSON.stringify(body);
    const hmac = sha256hmac(this.secret, encodedBody);
    await axios.post(this.url, encodedBody, {
      headers: {
        'Content-Type': 'application/json',
        'X-GitHub-Event': event,
        'X-GitHub-Delivery': crypto.randomBytes(16).toString('hex'),
        'X-Hub-Signature-256': `sha256=${hmac}`,
      },
      httpsAgent: new https.Agent({
        rejectUnauthorized: false,
      }),
    });
  }

  async sendPingWebhook(fullRepoName: string): Promise<void> {
    await this.sendWebhook('ping', {
      hook_id: crypto.randomInt(1, 1000000),
      repo: {
        full_name: fullRepoName,
      },
    });
  }

  async sendWorkflowJobWebhook(action: string, repo: string, ref: string): Promise<number> {
    const runId = crypto.randomInt(1, 1000000);
    await this.sendWebhook('workflow_job', {
      action,
      workflow_job: {
        id: crypto.randomInt(1, 1000000),
        run_id: runId,
        head_sha: ref,
        status: action,
        started_at: new Date(Date.now()).toISOString(),
      },
      repository: {
        id: crypto.randomInt(1, 1000),
        name: repo,
        html_url: `https://github.com/EliLillyCo/${repo}`,
        owner: {
          id: crypto.randomInt(1, 1000),
          login: 'EliLillyCo',
        },
      },
    });
    return runId;
  }
}

async function main() {
  const baseUrl = process.env.FORCEDX_SERVICES_BASE_URL;
  if (!baseUrl) {
    logger.error('FORCEDX_SERVICES_BASE_URL is not set');
    process.exit(1);
  }
  const secret = process.env.GITHUB_WEBHOOK_SECRET;
  if (!secret) {
    logger.error('GITHUB_WEBHOOK_SECRET is not set');
    process.exit(1);
  }
  const simulator = new GithubWebhookSimulator(`${baseUrl}/github-webhooks`, secret);
  try {
    // await simulator.sendPingWebhook('EliLillyCo/EDAT_MICO-DUMMY');
    const runId = await simulator.sendWorkflowJobWebhook(
      'queued',
      'EDAT_MICO-DUMMY',
      'bf7eca6db1bd047d4b587e5fc546edaec679f049'
    );
    // eslint-disable-next-line no-console
    console.log(runId);
  } catch (err) {
    logger.error(err);
    process.exit(1);
  }
}

main();
