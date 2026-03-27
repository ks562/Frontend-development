import { SSMClient, GetParametersByPathCommand, PutParameterCommand } from '@aws-sdk/client-ssm';

import { getConnectedAppCredentials, setConnectedAppCredentials } from './connectedApp';

jest.mock('@aws-sdk/client-ssm');

const SSM_PARAMETER_PREFIX = '/cirr-forcedx-services/salesforce/environments';

// Stub out the SSM client send command
const mockSsmClientSend = jest.fn();
const mockSsmClient = SSMClient as jest.MockedClass<typeof SSMClient>;
mockSsmClient.mockImplementation(
  () =>
    ({
      send: mockSsmClientSend,
    } as unknown as SSMClient)
);

beforeEach(() => {
  mockSsmClientSend.mockReset();
});

// Make GetParameterByPathCommand just return its input so it is easier to test
const mockGetParametersByPathCommand = GetParametersByPathCommand as jest.MockedClass<
  typeof GetParametersByPathCommand
>;
mockGetParametersByPathCommand.mockImplementation(
  (req) => req as unknown as GetParametersByPathCommand
);

/*
 * Checks that the GetParameterByPathCommand is what we expect and sets
 * up a mock response.
 */
function mockGetParametersByPath(environment: string, params: Record<string, string>) {
  const path = `${SSM_PARAMETER_PREFIX}/${environment}`;
  const parameterList = Object.entries(params).map(([key, value]) => ({
    Name: `${path}/${key}`,
    Type: 'SecureString',
    Value: value,
  }));

  mockSsmClientSend.mockImplementation((req) => {
    expect(req).toEqual({
      Path: path,
      ParameterFilters: [
        {
          Key: 'Type',
          Values: ['String', 'SecureString'],
        },
      ],
      Recursive: false,
      WithDecryption: true,
    });

    return Promise.resolve({
      Parameters: parameterList,
    });
  });
}

describe('get connected app credentials', () => {
  test.each([['test.lly.testdev'], ['test.lly.testci']])(
    "returns %s's credentials from parameter store",
    async (env) => {
      const expected = {
        username: `${env}-user`,
        clientId: 'test-client-id',
        clientSecret: 'test-client-secret',
        certificate: 'test-certificate',
        key: 'test-key',
      };
      mockGetParametersByPath(env, expected);

      const creds = await getConnectedAppCredentials(env);

      expect(creds).toEqual(expected);
    }
  );

  test('throws error when no parameters are found', async () => {
    const env = 'test.lly.testdev';
    mockGetParametersByPath(env, {});

    await expect(() => getConnectedAppCredentials(env)).rejects.toThrow(
      `No connected app credentials found for the "${env}" Salesforce environment. Have you configured them?`
    );
  });

  test.each([['username'], ['clientId'], ['clientSecret'], ['certificate'], ['key']])(
    'missing "%s" throws error',
    async (missingParam) => {
      const env = 'test.lly.testdev';
      const params: Record<string, string> = {
        username: 'test-user',
        clientId: 'test-client-id',
        clientSecret: 'test-client-secret',
        certificate: 'test-certificate',
        key: 'test-key',
      };
      delete params[missingParam];
      mockGetParametersByPath(env, params);

      await expect(() => getConnectedAppCredentials(env)).rejects.toThrow(
        `Salesforce environment "${env}" is missing credential(s): ${missingParam}. Please check AWS parameter store.`
      );
    }
  );

  test('all missing credentials are reported', async () => {
    const env = 'test.lly.testdev';
    mockGetParametersByPath(env, {
      clientId: 'test-client-id',
      certificate: 'test-certificate',
      key: 'test-key',
    });

    await expect(() => getConnectedAppCredentials(env)).rejects.toThrow(
      `Salesforce environment "${env}" is missing credential(s): username, clientSecret. Please check AWS parameter store.`
    );
  });

  test('extra parameters are ignored', async () => {
    const env = 'test.lly.testdev';
    mockGetParametersByPath(env, {
      username: 'test-user',
      clientId: 'test-client-id',
      clientSecret: 'test-client-secret',
      certificate: 'test-certificate',
      extra: 'Read all about it',
      key: 'test-key',
    });

    const creds = await getConnectedAppCredentials(env);

    expect(creds).toEqual({
      username: 'test-user',
      clientId: 'test-client-id',
      clientSecret: 'test-client-secret',
      certificate: 'test-certificate',
      key: 'test-key',
    });
  });
});

// Make PutParameterCommand just return its input so it is easier to test
const mockPutParameterCommand = PutParameterCommand as jest.MockedClass<typeof PutParameterCommand>;
mockPutParameterCommand.mockImplementation((req) => req as unknown as PutParameterCommand);

/*
 * Checks that the PutParameterCommand is what we expect and sets up a
 * mock response.
 */
function mockPutParameter(environment: string, params: Array<{ name: string; value: string }>) {
  const basePath = `${SSM_PARAMETER_PREFIX}/${environment}`;
  params.forEach(({ name, value }) => {
    mockSsmClientSend.mockImplementationOnce((req) => {
      expect(req).toEqual({
        Name: `${basePath}/${name}`,
        Overwrite: true,
        Type: 'SecureString',
        Value: value,
      });
      return Promise.resolve({});
    });
  });
}

describe('set connected app credentials', () => {
  test.each([['test.lly.testdev'], ['test.lly.testci']])(
    "sets %s's credentials in parameter store",
    async (env) => {
      mockPutParameter(env, [
        { name: 'username', value: `${env}-user` },
        { name: 'clientId', value: 'test-client-id' },
        { name: 'clientSecret', value: 'test-client-secret' },
        { name: 'certificate', value: 'test-certificate' },
        { name: 'key', value: 'test-key' },
      ]);

      await setConnectedAppCredentials(env, {
        username: `${env}-user`,
        clientId: 'test-client-id',
        clientSecret: 'test-client-secret',
        certificate: 'test-certificate',
        key: 'test-key',
      });

      expect(mockSsmClientSend).toHaveBeenCalledTimes(5);
    }
  );
});
