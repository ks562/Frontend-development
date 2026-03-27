import { Static, Type } from '@sinclair/typebox';
import axios, { AxiosInstance, AxiosRequestConfig, AxiosResponse, Method } from 'axios';
import { NotFoundError, UserSafeError } from './errors';

export const microsoftGraphConfigSchema = Type.Object({
  tenant: Type.String({
    default: '18a59a81-eea8-4c30-948a-d8824cdc2580',
  }),
  scopes: Type.String({
    default: 'https://graph.microsoft.com/.default',
  }),
  clientId: Type.String({
    minLength: 10,
  }),
  clientSecret: Type.String({
    minLength: 10,
  }),
  baseURL: Type.String({
    default: 'https://graph.microsoft.com',
  }),
});

export type MicrosoftGraphConfig = Static<typeof microsoftGraphConfigSchema>;

type RecordsResponse<T> = {
  value: T[];
};

type UserInfo = {
  id: string;
  givenName: string;
  surname: string;
  onPremisesSamAccountName: string;
};

type AuthResponse = {
  access_token: string;
  expires_in: number;
};
export interface MicrosoftGraphError {
  detail?: string;
  message?: string;
}
interface MicrosoftGraphErrorResponse {
  status?: string;
  error?: MicrosoftGraphError;
}
function escapeSingleQuoted(userName: string): string {
  return userName.replace(/'/g, "''");
}

function formatErrorResponse(response: AxiosResponse<MicrosoftGraphErrorResponse>): string {
  const status = response.status || 500;
  const { error } = response.data;
  const message = error?.message || 'Internal Error';
  if (!error?.detail) {
    return `[HTTP ${status}] ${message}`;
  }
  return `[HTTP ${status}] ${message}\n${error.detail}`;
}

function getMicrosoftGraghAPIToken(microsoftGraphConfig: MicrosoftGraphConfig) {
  let token = '';
  let tokenExpiresAt = 0;

  return async () => {
    const now = Date.now();
    if (now < tokenExpiresAt) {
      return token;
    }
    try {
      const tokenRes = await axios.post<AuthResponse>(
        `https://login.microsoftonline.com/${microsoftGraphConfig.tenant}/oauth2/v2.0/token`,
        new URLSearchParams({
          grant_type: 'client_credentials',
          tenant: microsoftGraphConfig.tenant,
          client_id: microsoftGraphConfig.clientId,
          client_secret: microsoftGraphConfig.clientSecret,
          scope: microsoftGraphConfig.scopes,
        })
      );
      token = tokenRes.data.access_token;
      tokenExpiresAt = now + tokenRes.data.expires_in * 1000;
      return token;
    } catch (err) {
      if (err.response) {
        const message = formatErrorResponse(err.response);
        const apiError = new Error(`[MS GRAPH][AUTH]${message}`);
        Object.assign(apiError, { httpStatus: err.response.status });
        throw apiError;
      } else if (err.request) {
        throw new Error(`[MS GRAPH][AUTH][TIMEOUT] ${err.message}`);
      } else {
        throw new Error(`[MS GRAPH][AUTH][FAILED_REQUEST] ${err.message}`);
      }
    }
  };
}

export default class MicrosoftGraph {
  private readonly client: AxiosInstance;
  private getToken: () => Promise<string>;

  constructor(config: MicrosoftGraphConfig) {
    this.getToken = getMicrosoftGraghAPIToken(config);
    this.client = axios.create({
      baseURL: config.baseURL,
      timeout: 30000,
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
    const token = await this.getToken();
    const requestConfig: AxiosRequestConfig = {
      method,
      url: endpoint,
      headers: {
        Authorization: `Bearer ${token}`,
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
        const apiError = new Error(`[MS GRAPH][${method} ${endpoint}]${message}`);
        Object.assign(apiError, { httpStatus: err.response.status });
        throw apiError;
      } else if (err.request) {
        throw new Error(`[MS GRAPH][${method} ${endpoint}][TIMEOUT] ${err.error.message}`);
      } else {
        throw new Error(`[MS GRAPH][${method} ${endpoint}][FAILED_REQUEST] ${err.error.message}`);
      }
    }
  }

  async getSNOWFormatedUserName(name: string | null): Promise<string | null> {
    if (!name) {
      throw new UserSafeError('Invalid User Name');
    }
    const userName = escapeSingleQuoted(name);
    const res = await this.request<RecordsResponse<UserInfo>>('GET', '/v1.0/users', {
      params: {
        $filter: `mail eq '${userName}@network.lilly.com' \
                or mail eq '${userName}@lilly.com' \
                or proxyAddresses/any(address:address eq 'smtp: ${userName}@network.lilly.com') \
                or proxyAddresses/any(address:address eq 'smtp: ${userName}@lilly.com') `,
        $select: 'id, givenName, surname, onPremisesSamAccountName',
      },
    });
    if (res.value.length !== 1) {
      throw new NotFoundError(`User "${userName}" not found`);
    }
    const formatedUserName = `${res.value[0].givenName} ${res.value[0].surname} (${res.value[0].onPremisesSamAccountName})`;
    return formatedUserName;
  }
}
