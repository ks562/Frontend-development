/* eslint-disable consistent-return */
/* eslint-disable no-console */

import readline from 'readline';

import axios from 'axios';
import { program } from 'commander';

import { SlackResponse } from '../slack';
import { calculateSlackSignature } from '../slack/signature';

// eslint-disable-next-line consistent-return
function assertEnvVar(name: string, defaultValue?: string): string {
  const value = process.env[name];
  if (value) {
    return value;
  }
  if (defaultValue) {
    return defaultValue;
  }
  console.error(`Environment variable "${name}" must be set`);
  process.exit(1);
}

async function runSlashCommand(command: string, text: string): Promise<SlackResponse> {
  const appId = assertEnvVar('SLACK_APP_ID');
  const secret = assertEnvVar('SLACK_SIGNING_SECRET');

  const commandRequest = new URLSearchParams({
    team_id: 'T4QSPCKDW',
    team_domain: 'elililly-sandbox',
    channel_id: 'D03F2KE2QBT',
    channel_name: 'directmessage',
    user_id: 'U03E9CSGA79',
    // user_name: 'Xiang Gu (L027560)',
    user_name: 'gu_xiang',
    command,
    text,
    api_app_id: appId,
    trigger_id: '1112200333467.445665556765.edgg666xxxxvggdbvcsbntghtrc',
    response_url: 'https://some.test.url',
  });

  const signatureTimestamp = Math.floor(Date.now() / 1000);
  const signature = calculateSlackSignature(
    secret,
    signatureTimestamp,
    Buffer.from(commandRequest.toString())
  );

  try {
    const res = await axios.post<SlackResponse>(
      'https://localhost:3000/api/slack/command',
      commandRequest,
      {
        headers: {
          'X-Slack-Signature': signature,
          'X-Slack-Request-Timestamp': signatureTimestamp.toString(),
        },
      }
    );
    return res.data;
  } catch (err) {
    if (err.response) {
      const message = JSON.stringify(err.response.data, null, 2);
      const apiError = new Error(`[API ERROR] ${message}`);
      Object.assign(apiError, { httpStatus: err.response.status });
      throw apiError;
    } else if (err.request) {
      throw new Error(`[TIMEOUT] ${err.message}`);
    } else {
      throw new Error(`[FAILED_REQUEST] ${err.message}`);
    }
  }
}

program.version('1.0.0').description('Simulate requests from Slack');

program
  .command('command')
  .description('Simulate a slash command from Slack')
  .argument('<command>', 'slash command name')
  .argument('<message...>', 'slash command text')
  .action(async (command, message) => {
    const responseMessage = await runSlashCommand(command, message.join(' '));
    console.log(JSON.stringify(responseMessage, null, 2));
  });

program.command('interactive', { isDefault: true }).action(async () => {
  console.log(
    'Running in interactive mode. Run Slack simulator with the `--help` option to get information on other modes.'
  );
  console.log('Type your test message(s) below.');

  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });
  const exitWords = ['exit', 'quit', 'bye'];

  rl.prompt();
  rl.on('line', async (line) => {
    const trimmedLine = line.trim();

    if (trimmedLine.length === 0) {
      rl.prompt();
      return;
    }

    if (exitWords.includes(trimmedLine.toLowerCase())) {
      process.exit(0);
    }

    if (line.startsWith('/')) {
      const [command] = trimmedLine.split(' ', 1);
      const text = trimmedLine.slice(command.length).trim();
      const responseMessage = await runSlashCommand(command, text);
      console.log(JSON.stringify(responseMessage, null, 2));
    } else {
      console.log(`Say what? I might have heard '${trimmedLine}'`);
    }

    rl.prompt();
  }).on('close', () => {
    process.exit(0);
  });
});

async function main() {
  try {
    await program.parseAsync();
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
