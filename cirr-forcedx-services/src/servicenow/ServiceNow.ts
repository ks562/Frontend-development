import axios from 'axios';
import type { AxiosInstance, AxiosRequestConfig, AxiosResponse, Method } from 'axios';
import _ from 'lodash';

import { UserSafeError } from '../helpers/errors';
import { rootLogger } from '../helpers/logger';

import * as snow from './types';

const logger = rootLogger.child({ module: 'servicenow' });

export interface ServiceNowOptions {
  readonly baseUrl: string;
  readonly username: string;
  readonly password: string;
  readonly timeout?: number;
}

interface ServiceNowResponse<T> {
  result: T;
  status?: string;
  error?: snow.ServiceNowError;
}

interface ServiceNowErrorResponse {
  status?: string;
  error?: snow.ServiceNowError;
}

interface QueryTableOptions {
  limit?: number;
  offset?: number;
  fields?: string[];
  query?: string;
}

function route(strings: TemplateStringsArray, ...keys: any[]) {
  const encodedKeys = keys.map((k) => encodeURIComponent(k.toString()));
  return _.flatten(_.zip(strings, encodedKeys)).join('');
}

function formatErrorResponse(response: AxiosResponse<ServiceNowErrorResponse>): string {
  const status = response.status || 500;
  const { error } = response.data;
  const message = error?.message || 'Internal Error';
  if (!error?.detail) {
    return `[HTTP ${status}] ${message}`;
  }
  return `[HTTP ${status}] ${message}\n${error.detail}`;
}

export default class ServiceNow implements snow.ServiceNowClient {
  private readonly client: AxiosInstance;
  private readonly username: string;
  private readonly password: string;

  constructor(options: ServiceNowOptions) {
    this.username = options.username;
    this.password = options.password;
    this.client = axios.create({
      baseURL: options.baseUrl,
      timeout: options.timeout || 30000,
      auth: {
        username: this.username,
        password: this.password,
      },
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
    });
  }

  private async request<T>(
    method: Method,
    endpoint: string,
    config?: AxiosRequestConfig
  ): Promise<T> {
    const requestConfig: AxiosRequestConfig = {
      method,
      url: endpoint,
    };

    if (config) {
      requestConfig.headers = config.headers;
      requestConfig.params = config.params;
      requestConfig.data = config.data;
    }

    try {
      const res = await this.client.request<ServiceNowResponse<T>>(requestConfig);
      return res.data.result;
    } catch (err) {
      if (err.response) {
        const message = formatErrorResponse(err.response);
        logger.error(message, err.response.data);
        const apiError = new Error(`[SERVICENOW][${method} ${endpoint}]${message}`);
        Object.assign(apiError, { httpStatus: err.response.status });
        throw apiError;
      } else if (err.request) {
        throw new Error(`[SERVICENOW][${method} ${endpoint}][TIMEOUT] ${err.message}`);
      } else {
        throw new Error(`[SERVICENOW][${method} ${endpoint}][FAILED_REQUEST] ${err.message}`);
      }
    }
  }

  private async queryTable<T>(table: string, options: QueryTableOptions): Promise<T[]> {
    const params: Record<string, string | undefined> = {
      sysparm_query: options.query,
    };
    if (options.limit !== undefined) {
      params.sysparm_limit = options.limit.toString();
    }
    if (options.offset !== undefined) {
      params.sysparm_offset = options.offset.toString();
    }
    if (Array.isArray(options.fields)) {
      params.sysparm_fields = options.fields.join(',');
    }
    return this.request<T[]>('GET', route`/api/now/v2/table/${table}`, {
      params,
    });
  }

  async getChangeRequest(changeRequestNumber: string): Promise<snow.ServiceNowChangeRequest> {
    const results = await this.queryTable<snow.ServiceNowChangeRequest>('change_request', {
      limit: 1,
      fields: ['number', 'approval'],
      query: `number=${changeRequestNumber}`,
    });
    if (results.length !== 1) {
      throw new UserSafeError(`Change request "${changeRequestNumber}" not found`, 404);
    }
    return results[0];
  }
}
