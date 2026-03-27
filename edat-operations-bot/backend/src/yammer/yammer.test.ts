import axios, { AxiosInstance } from 'axios';
import Yammer from './yammer';

jest.mock('axios');
const mockAxios = axios as unknown as jest.Mocked<typeof axios>;

const mockAxiosClient = {
  request: jest.fn(),
} as unknown as jest.Mocked<AxiosInstance>;
mockAxios.create.mockReturnValue(mockAxiosClient);

const yammerClient = new Yammer({
  baseURL: 'https://yammer.test',
  accessToken: 'unit test token',
  timeout: 30000,
  clientId: 'Client Id',
  clientSecret: 'Client Secret',
});

describe('yammer functions testing', () => {
  test('API call successful for post message to group', async () => {
    mockAxiosClient.request.mockResolvedValueOnce({
      data: {
        messages: [
          {
            id: 1943659707817984,
            sender_id: 1542076006400,
            delegate_id: null,
            replied_to_id: null,
            created_at: '2022/10/03 18:35:46 +0000',
            network_id: 2625292,
            message_type: 'update',
            sender_type: 'user',
            url: 'https://www.yammer.com/api/v1/messages/1943659707817984',
            web_url: 'https://www.yammer.com/lilly.com/messages/1943659707817984',
            group_id: 123,
            body: {
              parsed: 'testing',
              plain: 'testing',
              rich: 'testing',
            },
            thread_id: 1943659707817984,
            client_type: 'edat-operations-bot-local-dev',
            client_url: 'https://localhost:3001',
            system_message: false,
            direct_message: false,
            chat_client_sequence: null,
            language: null,
            notified_user_ids: [],
            privacy: 'private',
            attachments: [],
            liked_by: {
              count: 0,
              names: [],
            },
            supplemental_reply: false,
            content_excerpt: 'testing',
            group_created_id: 109940441088,
          },
        ],
      },
    });

    await yammerClient.postMessageToGroup(123, 'testing', 'title', 'announcement');

    expect(mockAxiosClient.request).toHaveBeenCalledWith({
      url: '/api/v1/messages.json',
      headers: {
        Authorization: 'Bearer unit test token',
      },
      method: 'POST',
      data: new URLSearchParams({
        group_id: '123',
        body: 'testing',
        title: 'title',
        is_rich_text: 'true',
        message_type: 'announcement',
      }),
    });
  });

  test('HTTP error throws error', async () => {
    const httpError = new Error('HTTP Error');
    Object.assign(httpError, {
      response: {
        status: 404,
        data: {
          body: ['not found'],
          code: 'not_found',
        },
      },
    });
    mockAxiosClient.request.mockRejectedValueOnce(httpError);

    const resultPromise = yammerClient.postMessageToGroup(123, 'testing', 'title', 'announcement');

    await expect(resultPromise).rejects.toThrow(
      '[YAMMER][POST /api/v1/messages.json][HTTP 404] {"body":["not found"],"code":"not_found"}'
    );
  });

  test('request timeout throws error', async () => {
    const timeoutError = new Error('30000 ms timeout exceeded');
    Object.assign(timeoutError, {
      request: {
        url: '/api/v1/messages.json',
      },
    });
    mockAxiosClient.request.mockRejectedValueOnce(timeoutError);

    const incidentPromise = yammerClient.postMessageToGroup(
      123,
      'testing',
      'title',
      'announcement'
    );

    await expect(incidentPromise).rejects.toThrow(
      '[YAMMER][POST /api/v1/messages.json][TIMEOUT] 30000 ms timeout exceeded'
    );
  });
});
