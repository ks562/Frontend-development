import {
  SSMClient,
  GetParametersByPathCommand,
  Parameter,
  PutParameterCommand,
} from '@aws-sdk/client-ssm';

import { SalesforceConnectedAppCredentials } from './types';
import { UserSafeError } from '../helpers/errors';

const SSM_PARAMETER_PREFIX = '/cirr-forcedx-services/salesforce/environments';

const credentialProperties = ['username', 'clientId', 'clientSecret', 'certificate', 'key'];

function extractParameters(parameters: Parameter[]): Record<string, string> {
  const result: Record<string, string> = {};
  parameters.forEach((parameter) => {
    const value = parameter.Value;
    if (!value) {
      return;
    }

    const path = parameter.Name;
    if (!path) {
      return;
    }

    const parts = path.split('/');
    if (parts.length < 1) {
      return;
    }
    const key = parts[parts.length - 1];

    result[key] = value;
  });
  return result;
}

export async function getConnectedAppCredentials(
  environment: string
): Promise<SalesforceConnectedAppCredentials> {
  const client = new SSMClient({});

  const response = await client.send(
    new GetParametersByPathCommand({
      Path: `${SSM_PARAMETER_PREFIX}/${environment}`,
      ParameterFilters: [
        {
          Key: 'Type',
          Values: ['String', 'SecureString'],
        },
      ],
      Recursive: false,
      WithDecryption: true,
    })
  );

  if (!response.Parameters || response.Parameters.length < 1) {
    throw new UserSafeError(
      `No connected app credentials found for the "${environment}" Salesforce environment. Have you configured them?`,
      404
    );
  }

  const creds = extractParameters(response.Parameters);

  // Remove extraneous properties
  Object.keys(creds).forEach((key) => {
    if (!credentialProperties.includes(key)) {
      delete creds[key];
    }
  });

  // Check that required properties are set
  const missingProperties: string[] = [];
  credentialProperties.forEach((key) => {
    if (!creds[key]) {
      missingProperties.push(key);
    }
  });
  if (missingProperties.length > 0) {
    throw new UserSafeError(
      `Salesforce environment "${environment}" is missing credential(s): ${missingProperties.join(
        ', '
      )}. Please check AWS parameter store.`,
      404
    );
  }

  return creds as unknown as SalesforceConnectedAppCredentials;
}

async function setConnectedAppCredential(
  client: SSMClient,
  environment: string,
  name: string,
  value: string
) {
  await client.send(
    new PutParameterCommand({
      Name: `${SSM_PARAMETER_PREFIX}/${environment}/${name}`,
      Overwrite: true,
      Type: 'SecureString',
      Value: value,
    })
  );
}

export async function setConnectedAppCredentials(
  environment: string,
  credentials: SalesforceConnectedAppCredentials
) {
  const client = new SSMClient({});
  await setConnectedAppCredential(client, environment, 'username', credentials.username);
  await setConnectedAppCredential(client, environment, 'clientId', credentials.clientId);
  await setConnectedAppCredential(client, environment, 'clientSecret', credentials.clientSecret);
  await setConnectedAppCredential(client, environment, 'certificate', credentials.certificate);
  await setConnectedAppCredential(client, environment, 'key', credentials.key);
}
