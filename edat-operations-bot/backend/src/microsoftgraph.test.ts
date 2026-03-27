import axios, { AxiosInstance } from 'axios';
import MicrosoftGraph from './microsoftgraph';

jest.mock('axios');

const mockAxios = axios as unknown as jest.Mocked<typeof axios>;
const mockClient = {
  request: jest.fn(),
} as unknown as jest.Mocked<AxiosInstance>;
mockAxios.create.mockReturnValue(mockClient);

const msGraph = new MicrosoftGraph({
  baseURL: 'https://graph.microsoft.test.com',
  tenant: 'test-001-test-002',
  scopes: 'https://graph.microsoft.test.com/.default',
  clientId: 'test-001-test-002',
  clientSecret: 'test001test002',
});

describe('Microsoft Graph API Authentication', () => {
  beforeAll(() => {
    mockClient.request.mockImplementation(() =>
      Promise.resolve({
        data: {
          value: [
            {
              id: '001',
              givenName: 'givenName',
              surname: 'surname',
              onPremisesSamAccountName: 'L001',
            },
          ],
        },
      })
    );
  });

  test('successful authentication return request data', async () => {
    mockAxios.post.mockImplementationOnce(() =>
      Promise.resolve({
        data: {
          access_token: 'this-is-a-test',
          expires_in: 0,
        },
      })
    );

    const formatedUserName = await msGraph.getSNOWFormatedUserName('surname_givenName');

    expect(mockAxios.post).toHaveBeenCalledWith(
      `https://login.microsoftonline.com/test-001-test-002/oauth2/v2.0/token`,
      new URLSearchParams({
        grant_type: 'client_credentials',
        tenant: 'test-001-test-002',
        client_id: 'test-001-test-002',
        client_secret: 'test001test002',
        scope: 'https://graph.microsoft.test.com/.default',
      })
    );

    expect(formatedUserName).toEqual('givenName surname (L001)');
  });

  test('invalid Microsoft credentails throws error', async () => {
    const authError = new Error('HTTP Error');
    Object.assign(authError, {
      response: {
        status: 401,
        data: {
          error: {
            message: 'Invalid authorization',
          },
        },
      },
    });
    mockAxios.post.mockImplementationOnce(() => Promise.reject(authError));

    const formatedUserName = msGraph.getSNOWFormatedUserName('surname_givenName');

    await expect(formatedUserName).rejects.toThrow(
      '[MS GRAPH][AUTH][HTTP 401] Invalid authorization'
    );
    expect(mockAxios.post).toHaveBeenCalled();
  });

  test('authorization timeout throws error', async () => {
    const timeoutError = new Error('10000 ms timeout exceeded');
    Object.assign(timeoutError, {
      request: {
        url: '/oauth2/v2.0/token',
      },
    });
    mockAxios.post.mockImplementationOnce(() => Promise.reject(timeoutError));

    const formatedUserName = msGraph.getSNOWFormatedUserName('surname_givenName');

    await expect(formatedUserName).rejects.toThrow(
      '[MS GRAPH][AUTH][TIMEOUT] 10000 ms timeout exceeded'
    );
    expect(mockAxios.post).toHaveBeenCalled();
  });

  test('failure to send request throws error', async () => {
    mockAxios.post.mockImplementationOnce(() => Promise.reject(new Error('Programming error')));

    const formatedUserName = msGraph.getSNOWFormatedUserName('surname_givenName');

    await expect(formatedUserName).rejects.toThrow(
      '[MS GRAPH][AUTH][FAILED_REQUEST] Programming error'
    );
    expect(mockAxios.post).toHaveBeenCalled();
  });
});

describe('Get Formated ServiceNow Name', () => {
  beforeAll(() => {
    mockAxios.post.mockResolvedValueOnce({
      data: {
        access_token: 'this-is-a-test',
        expires_in: 3600,
      },
    });
  });
  beforeEach(() => {
    mockClient.request.mockClear();
  });

  test('successfully retrieve the formated name', async () => {
    mockClient.request.mockImplementation(() =>
      Promise.resolve({
        data: {
          value: [
            {
              id: '001',
              givenName: 'givenName',
              surname: 'surname',
              onPremisesSamAccountName: 'L001',
            },
          ],
        },
      })
    );

    const formatedUserName = await msGraph.getSNOWFormatedUserName('surname_givenName');

    expect(formatedUserName).toEqual('givenName surname (L001)');
    expect(mockClient.request).toHaveBeenCalledWith({
      method: 'GET',
      url: '/v1.0/users',
      params: {
        $filter: `mail eq 'surname_givenName@network.lilly.com' \
                or mail eq 'surname_givenName@lilly.com' \
                or proxyAddresses/any(address:address eq 'smtp: surname_givenName@network.lilly.com') \
                or proxyAddresses/any(address:address eq 'smtp: surname_givenName@lilly.com') `,
        $select: 'id, givenName, surname, onPremisesSamAccountName',
      },
      headers: {
        Authorization: 'Bearer this-is-a-test',
      },
    });
  });

  test('convertion of the single queto to the double queto in user name', async () => {
    mockClient.request.mockImplementation(() =>
      Promise.resolve({
        data: {
          value: [
            {
              id: '001',
              givenName: "test'givenName",
              surname: "test'surname",
              onPremisesSamAccountName: 'L001',
            },
          ],
        },
      })
    );
    const formatedUserName = await msGraph.getSNOWFormatedUserName("test'surname_test'givenName");
    expect(mockClient.request).toHaveBeenCalledWith({
      method: 'GET',
      url: '/v1.0/users',
      params: {
        $filter: `mail eq 'test''surname_test''givenName@network.lilly.com' \
                or mail eq 'test''surname_test''givenName@lilly.com' \
                or proxyAddresses/any(address:address eq 'smtp: test''surname_test''givenName@network.lilly.com') \
                or proxyAddresses/any(address:address eq 'smtp: test''surname_test''givenName@lilly.com') `,
        $select: 'id, givenName, surname, onPremisesSamAccountName',
      },
      headers: {
        Authorization: 'Bearer this-is-a-test',
      },
    });

    expect(formatedUserName).toEqual("test'givenName test'surname (L001)");
  });

  test('cannot retrieve the missing user name throws not found error', async () => {
    mockClient.request.mockImplementation(() =>
      Promise.resolve({
        data: {
          value: [],
        },
      })
    );
    const formatedUserName = msGraph.getSNOWFormatedUserName('surname_givenName');

    await expect(formatedUserName).rejects.toThrow('User "surname_givenName" not found');
  });
});
