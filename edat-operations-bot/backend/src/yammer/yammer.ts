import axios, { AxiosInstance, AxiosRequestConfig, AxiosResponse, Method } from 'axios';
import { Static, Type } from '@sinclair/typebox';
import { YammerPostMessageResponse } from './yammerPostMessageResponse';

export const yammerConfigSchema = Type.Object({
  baseURL: Type.String({
    default: 'https://www.yammer.com',
  }),
  accessToken: Type.String({
    minLength: 10,
  }),
  timeout: Type.Integer({
    minimum: 0,
    default: 30000,
  }),
  clientId: Type.String(),
  clientSecret: Type.String(),
});

export type YammerConfig = Static<typeof yammerConfigSchema>;

// No docs on the error response format :(
type YammerErrorResponse = {
  body?: string[];
  code?: string;
};

function formatErrorResponse(response: AxiosResponse<YammerErrorResponse>): string {
  const status = response.status || 500;
  let message = 'Internal Error';
  if (response.data) {
    message = JSON.stringify(response.data);
  }
  return `[HTTP ${status}] ${message}`;
}

export default class Yammer {
  private readonly client: AxiosInstance;
  private readonly token: string;

  constructor(config: YammerConfig) {
    this.client = axios.create({
      baseURL: config.baseURL,
      timeout: 30000,
      headers: {
        Accept: 'application/json',
      },
    });

    this.token = config.accessToken;
  }

  private async request<T>(
    method: Method,
    endpoint: string,
    config?: AxiosRequestConfig
  ): Promise<T> {
    // const token = await this.getToken();
    const requestConfig: AxiosRequestConfig = {
      method,
      url: endpoint,
      headers: {
        Authorization: `Bearer ${this.token}`,
      },
    };

    if (config) {
      requestConfig.headers = {
        ...requestConfig.headers,
        ...config.headers,
      };
      requestConfig.params = config.params;
      requestConfig.data = config.data;
    }
    try {
      const res = await this.client.request<T>(requestConfig);
      return res.data;
    } catch (err) {
      if (err.response) {
        const message = formatErrorResponse(err.response);
        const apiError = new Error(`[YAMMER][${method} ${endpoint}]${message}`);
        Object.assign(apiError, { httpStatus: err.response.status });
        throw apiError;
      } else if (err.request) {
        throw new Error(`[YAMMER][${method} ${endpoint}][TIMEOUT] ${err.message}`);
      } else {
        throw new Error(`[YAMMER][${method} ${endpoint}][FAILED_REQUEST] ${err.message}`);
      }
    }
  }

  async postMessageToGroup(
    groupId: number,
    body: string,
    title: string,
    messageType: string
  ): Promise<number> {
    const response = await this.request<YammerPostMessageResponse>(
      'POST',
      '/api/v1/messages.json',
      {
        data: new URLSearchParams({
          group_id: groupId.toString(),
          body,
          title,
          is_rich_text: 'true',
          message_type: messageType,
        }),
      }
    );
    if (response.messages.length !== 1) {
      throw new Error(`PostMessageToGroup: Multiple messages`);
    }
    return response.messages[0].id;
  }
}
