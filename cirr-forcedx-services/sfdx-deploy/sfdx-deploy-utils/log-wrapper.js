#!/usr/bin/env node

/*
 * Run a command and upload its stdout and stderr to
 * cirr-forcex-services. When the command exits set the deployment
 * status accordingly.
 */

/* eslint-disable no-console */

const { spawn } = require('child_process');
const stream = require('stream');

const axios = require('axios');

const MAX_CHUNK_SIZE = 50000;

function printUsage(exit = false) {
  const usage = 'usage: log-wrapper [options] -- COMMAND...';
  if (exit) {
    console.error(usage);
    process.exit(1);
  } else {
    console.log(usage);
  }
}

function assertEnvironmentVariable(name) {
  const value = process.env[name];
  if (!value) {
    throw new Error(`${name} must be set`);
  }
  return value;
}

function parseOptions() {
  const doubleDashIndex = process.argv.indexOf('--');
  if (doubleDashIndex === -1) {
    printUsage(true);
  }
  const commandLine = process.argv.slice(doubleDashIndex + 1);
  if (commandLine.length < 1) {
    printUsage(true);
  }

  return {
    commandLine,
    baseUrl: assertEnvironmentVariable('FORCEDX_SERVICES_BASE_URL'),
    auth: {
      clientId: assertEnvironmentVariable('FORCEDX_SERVICES_CLIENT_ID'),
      clientSecret: assertEnvironmentVariable('FORCEDX_SERVICES_CLIENT_SECRET'),
      scope: assertEnvironmentVariable('FORCEDX_SERVICES_SCOPE'),
      azureAdTenantId: assertEnvironmentVariable('AZURE_AD_TENANT'),
    },
    deploymentId: assertEnvironmentVariable('DEPLOYMENT_ID'),
  };
}

function tee(command, args) {
  const output = new stream.PassThrough();
  const child = spawn(command, args);

  child.stdout.pipe(process.stdout, { end: false });
  child.stdout.pipe(output, { end: false });

  child.stderr.pipe(process.stderr, { end: false });
  child.stderr.pipe(output, { end: false });

  child.on('close', (code) => {
    if (code === 0) {
      output.emit('end');
    } else {
      const err = new Error(`"${command}" exited with non-zero status`);
      output.emit('error', err);
    }
  });

  child.on('error', (err) => {
    output.emit('error', err);
  });

  return output;
}

function chunkString(value, maxSize) {
  const chunks = [];
  while (value.length > maxSize) {
    chunks.push(value.slice(0, maxSize));
    value = value.slice(maxSize);
  }
  chunks.push(value);
  return chunks;
}

function formatErrorResponse(response) {
  const status = response.status || 500;
  const message = response.data.message || 'Internal Error';
  return `[HTTP ${status}] ${message}`;
}

class DeploymentLog extends stream.Writable {
  constructor(baseUrl, auth, deploymentId, options) {
    super(options);

    this.deploymentId = deploymentId;

    this.client = axios.create({
      baseURL: baseUrl,
    });
    this.auth = auth;
    this.token = null;
    this.tokenExpiresAt = new Date();

    this.uploadPromises = [];
  }

  async getToken() {
    const now = new Date();
    if (this.token && now < this.tokenExpiresAt) {
      return this.token;
    }

    try {
      /* eslint-disable camelcase */
      const authUrl = `https://login.microsoftonline.com/${this.auth.azureAdTenantId}/oauth2/v2.0/token`;
      const res = await axios.post(
        authUrl,
        new URLSearchParams({
          client_id: this.auth.clientId,
          client_secret: this.auth.clientSecret,
          grant_type: 'client_credentials',
          scope: this.auth.scope,
        })
      );
      const { expires_in, access_token } = res.data;
      this.token = access_token;
      this.tokenExpiresAt = new Date(now.getTime() + expires_in * 1000);
      return this.token;
      /* eslint-enable camelcase */
    } catch (err) {
      if (err.response) {
        const apiError = new Error('[cirr-forcedx-services-auth] Authentication failed');
        Object.assign(apiError, { httpStatus: err.response.status });
        throw apiError;
      } else if (err.request) {
        throw new Error(`[cirr-forcedx-services-auth] Authentication timed out. ${err.message}`);
      } else {
        throw new Error(`[cirr-forcedx-services-auth] Failed to make request. ${err.message}`);
      }
    }
  }

  async request(method, endpoint, config) {
    const token = await this.getToken();

    const requestConfig = {
      method,
      url: endpoint,
      headers: {
        Authorization: `Bearer ${token}`,
      },
    };

    if (config) {
      Object.assign(requestConfig.headers, config.headers);
      requestConfig.params = config.params;
      requestConfig.data = config.data;
    }

    try {
      const res = await this.client.request(requestConfig);
      return res.data.data;
    } catch (err) {
      if (err.response) {
        const message = formatErrorResponse(err.response);
        throw new Error(`[cirr-forcedx-services]${message}`, err.response.status);
      } else if (err.request) {
        throw new Error(`[cirr-forcedx-services] Request to ${endpoint} timed out.`);
      } else {
        throw err;
      }
    }
  }

  async get(endpoint, config) {
    return this.request('GET', endpoint, config);
  }

  async post(endpoint, data, config) {
    return this.request('POST', endpoint, {
      data,
      ...config,
    });
  }

  updateLog(message, state) {
    const id = encodeURIComponent(this.deploymentId);
    if (message) {
      chunkString(message, MAX_CHUNK_SIZE).forEach((messagePiece) => {
        const uploadPromise = this.post(`/deployments/${id}/logs`, {
          logChunk: {
            content: messagePiece,
            timestamp: new Date(Date.now()),
          },
        });
        this.uploadPromises.push(uploadPromise);
      });
    }
    if (state) {
      const uploadPromise = this.post(`/deployments/${id}/logs`, {
        state,
      });
      this.uploadPromises.push(uploadPromise);
    }
  }

  log(message) {
    this.updateLog(message);
  }

  success(message) {
    this.updateLog(message, 'SUCCEEDED');
  }

  failure(message) {
    this.updateLog(message, 'FAILED');
  }

  async upload(logStream) {
    logStream.on('data', (data) => {
      this.log(data.toString());
    });

    // Wait for deployment log stream to complete
    await new Promise((resolve) => {
      logStream.on('end', () => {
        this.success();
        resolve();
      });

      logStream.on('error', (err) => {
        this.failure(`[ERROR] ${err.message}\n`);
        resolve();
      });
    });

    // Wait for all our upload requests to be completed
    const uploads = await Promise.allSettled(this.uploadPromises);

    // Log any upload requests that failed
    let failedUploads = 0;
    uploads.forEach((upload) => {
      if (upload.status === 'rejected') {
        failedUploads += 1;
        console.error(`[ERROR] ${upload.reason.message}`);
      }
    });
    if (failedUploads > 0) {
      console.error(`[ERROR] ${failedUploads} log chunks failed to upload`);
    }
  }
}

async function main() {
  const options = parseOptions();
  const log = new DeploymentLog(options.baseUrl, options.auth, options.deploymentId);

  const command = options.commandLine[0];
  const args = options.commandLine.slice(1);
  const commandOutput = tee(command, args);

  await log.upload(commandOutput);
}

main().catch((err) => {
  const msg = err.stack || err.message;
  console.error(`[ERROR] ${msg}`);
  process.exit(1);
});
