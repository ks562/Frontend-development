/* eslint-disable max-classes-per-file */

import fs from 'fs/promises';
import { Agent as HttpsAgent } from 'https';
import path from 'path';
// import { URLSearchParams } from 'url';
// import { fileURLToPath } from "url";

import xml2js from 'xml2js';
import axios, { AxiosInstance, AxiosRequestConfig, AxiosResponse, Method } from 'axios';

import { rootLogger } from '../helpers/logger';

const logger = rootLogger.child({ module: 'xml-loader' });

interface LookupTable {
  (name: string): Promise<number>;
}

interface LookupTableOptions {
  route: string;
  idAttribute: string;
  nameAttribute: string;
}

interface GenericException {
  app: string;
  org: string;
  type: string;
  name: string;
  approvedBy: string;
  justification: string;
  expiresAt: Date | null;
}

interface CheckmarxException {
  app: string;
  queryName: string;
  file: string;
  line: string;
  column: string;
  approvedBy: string;
  justification: string;
  expiresAt: Date | null;
}

interface Exceptions {
  generics: GenericException[];
  cxResults: CheckmarxException[];
}

interface RegexTemplate {
  type: string;
  pattern: string;
  description: string;
  approvedBy: string;
}

interface MetadataType {
  name: string;
  directoryName: string;
  suffix: string;
  hasMetaFile: boolean;
  inFolder: boolean;
  children: string | null;
}

interface Permission {
  name: string;
  apiName: string;
  description: string;
  rating: string | null;
  notes: string | null;
}

// interface MicrosoftOauthResponse {
//   access_token: string;
//   expires_in: number;
// }

interface ForceDxServicesClientOptions {
  url: string;
  token: string;
  // clientId: string;
  // clientSecret: string;
  // scope: string;
  // azureAdTenantId: string;
}

export interface ApiResponseBody<T, E = any> {
  type: string;
  message: string;
  data?: T;
  error?: E;
}

class ApiError extends Error {
  readonly httpStatus: number = 500;

  constructor(message: string, status = 500) {
    super(message);
    this.httpStatus = status;
  }
}

function formatErrorResponse(response: AxiosResponse<ApiResponseBody<undefined>>): string {
  const status = response.status || 500;
  const message = response.data.message || 'Internal Error';
  return `[HTTP ${status}] ${message}`;
}

class ForceDxServicesClient {
  private readonly client: AxiosInstance;

  // private readonly clientId: string;
  // private readonly clientSecret: string;
  // private readonly scope: string;
  // private readonly azureAdTenantId: string;

  private token: string;
  // private token: string | null;
  // private tokenExpiresAt: Date;

  private readonly applications: LookupTable;
  private readonly exceptionTypes: LookupTable;
  private readonly regexTemplateTypes: LookupTable;

  constructor(options: ForceDxServicesClientOptions) {
    this.client = axios.create({
      baseURL: options.url,
      httpsAgent: new HttpsAgent({
        rejectUnauthorized: process.env.NODE_ENV !== 'development',
      }),
    });

    // this.clientId = options.clientId;
    // this.clientSecret = options.clientSecret;
    // this.scope = options.scope;
    // this.azureAdTenantId = options.azureAdTenantId;

    this.token = options.token;
    // this.token = null;
    // this.tokenExpiresAt = new Date(Date.now());

    this.applications = this.memoizeLookupTable({
      route: '/applications',
      idAttribute: 'id',
      nameAttribute: 'name',
    });
    this.exceptionTypes = this.memoizeLookupTable({
      route: '/exception-types',
      idAttribute: 'id',
      nameAttribute: 'name',
    });
    this.regexTemplateTypes = this.memoizeLookupTable({
      route: '/regex-template-types',
      idAttribute: 'id',
      nameAttribute: 'name',
    });
  }

  private async getToken(): Promise<string> {
    return this.token;
  }

  // private async getToken(): Promise<string> {
  //   const now = new Date();
  //   if (this.token && now < this.tokenExpiresAt) {
  //     return this.token;
  //   }

  //   try {
  //     /* eslint-disable camelcase */
  //     const authUrl = `https://login.microsoftonline.com/${this.azureAdTenantId}/oauth2/v2.0/token`;
  //     const res = await axios.post<MicrosoftOauthResponse>(
  //       authUrl,
  //       new URLSearchParams({
  //         client_id: this.clientId,
  //         client_secret: this.clientSecret,
  //         grant_type: 'client_credentials',
  //         scope: this.scope,
  //       })
  //     );
  //     const { expires_in, access_token } = res.data;
  //     this.token = access_token;
  //     this.tokenExpiresAt = new Date(now.getTime() + expires_in * 1000);
  //     return this.token;
  //     /* eslint-enable camelcase */
  //   } catch (err) {
  //     if (err.response) {
  //       const apiError = new Error('[cirr-forcedx-services-auth] Authentication failed');
  //       Object.assign(apiError, { httpStatus: err.response.status });
  //       throw apiError;
  //     } else if (err.request) {
  //       throw new Error(`[cirr-forcedx-services-auth] Authentication timed out. ${err.message}`);
  //     } else {
  //       throw new Error(`[cirr-forcedx-services-auth] Failed to make request. ${err.message}`);
  //     }
  //   }
  // }

  async request<T>(
    method: Method,
    endpoint: string,
    config?: AxiosRequestConfig
  ): Promise<T | undefined> {
    const token = await this.getToken();

    const requestConfig: AxiosRequestConfig = {
      method,
      url: endpoint,
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/json',
      },
    };

    if (config) {
      Object.assign(requestConfig.headers, config.headers);
      requestConfig.params = config.params;
      requestConfig.data = config.data;
    }

    try {
      const res = await this.client.request<ApiResponseBody<T>>(requestConfig);
      return res.data.data;
    } catch (err) {
      if (err.response) {
        const message = formatErrorResponse(err.response);
        throw new ApiError(`[cirr-forcedx-services]${message}`, err.response.status);
      } else if (err.request) {
        throw new Error(`[cirr-forcedx-services] Request to ${endpoint} timed out.`);
      } else {
        throw err;
      }
    }
  }

  async get<T>(endpoint: string, config?: AxiosRequestConfig): Promise<T | undefined> {
    return this.request<T>('GET', endpoint, config);
  }

  async post<T, D = any>(
    endpoint: string,
    data: D,
    config?: AxiosRequestConfig
  ): Promise<T | undefined> {
    return this.request<T>('POST', endpoint, {
      data,
      ...config,
    });
  }

  memoizeLookupTable(options: LookupTableOptions): LookupTable {
    let table: Record<string, number>;

    return async (name) => {
      if (!table) {
        const data = await this.get<any>(options.route);
        table = {};
        data.forEach((row: any) => {
          const rowName = row[options.nameAttribute];
          const rowId = row[options.idAttribute];
          table[rowName] = rowId;
        });
      }
      let id = table[name];
      if (!id) {
        const data = await this.post<any>(options.route, { name });
        id = data.id;
        table[name] = id;
      }
      return id;
    };
  }

  async getOrCreateApplication(name: string): Promise<number> {
    return this.applications(name);
  }

  async getOrCreateExeceptionType(name: string): Promise<number> {
    return this.exceptionTypes(name);
  }

  async getOrCreateRegexTemplateType(name: string): Promise<number> {
    return this.regexTemplateTypes(name);
  }

  async addGenericException(exception: GenericException): Promise<void> {
    const applicationId = await this.getOrCreateApplication(exception.app);
    const exceptionTypeId = await this.getOrCreateExeceptionType(exception.type);
    await this.post('/exceptions', {
      applicationId,
      exceptionTypeId,
      name: exception.name,
      justification: exception.justification,
      approvedBy: exception.approvedBy,
      expiresAt: exception.expiresAt,
    });
  }

  async addCheckmarxException(exception: CheckmarxException): Promise<void> {
    const applicationId = await this.getOrCreateApplication(exception.app);
    await this.post('/checkmarx-exceptions', {
      applicationId,
      queryName: exception.queryName,
      file: exception.file,
      line: exception.line,
      column: exception.column,
      justification: exception.justification,
      approvedBy: exception.approvedBy,
      expiresAt: exception.expiresAt,
    });
  }

  async addRegexTemplate(template: RegexTemplate): Promise<void> {
    const regexTemplateTypeId = await this.getOrCreateRegexTemplateType(template.type);
    await this.post('/regex-templates', {
      regexTemplateTypeId,
      pattern: template.pattern,
      description: template.description,
      approvedBy: template.approvedBy,
    });
  }

  async addMetadataType(metadataType: MetadataType): Promise<void> {
    await this.post('/metadata-types', metadataType);
  }

  async addPermission(permission: Permission): Promise<void> {
    await this.post('/permissions', permission);
  }
}

function expirationDate(expirationDateInput: string): Date | null {
  const re = /^\d{8}$/;
  if (expirationDateInput.toString() === '') {
    return null;
  }
  if (expirationDateInput.toString().length < 8 || !re.test(expirationDateInput)) {
    throw new Error(`Invalid expiration date "${expirationDateInput}"`);
  } else {
    const year = parseInt(expirationDateInput.toString().substring(0, 4), 10);
    const month = parseInt(expirationDateInput.toString().substring(4, 6), 10);
    const date = parseInt(expirationDateInput.toString().substring(6, 8), 10);
    return new Date(Date.UTC(year, month - 1, date));
  }
}

function validateEmptyInput(inputValue: any): string | null {
  if (inputValue.toString() === '') {
    return null;
  }
  return inputValue.toString();
}

function checkBooleanValue(inputValue: any): boolean {
  if (inputValue.toString() === 'true') {
    return true;
  }
  if (inputValue.toString() === 'false') {
    return false;
  }
  throw new Error(`Invalid value "${inputValue}"`);
}

export async function parseExceptionsXml(xmlData: string): Promise<Exceptions> {
  const result = await xml2js.parseStringPromise(xmlData);
  const genericsData = [];
  const cxResultsData = [];
  if ('generics' in result.exceptions) {
    const { generics } = result.exceptions;
    for (let i = 0; i < generics.length; i += 1) {
      genericsData.push({
        app: generics[i].app.toString(),
        org: generics[i].org.toString(),
        type: generics[i].type.toString(),
        name: generics[i].item.toString(),
        approvedBy: generics[i].approvedBy.toString(),
        justification: generics[i].justification.toString(),
        expiresAt: expirationDate(generics[i].expiresYyyyMmDd),
      });
    }
  }
  if ('cxResults' in result.exceptions) {
    const { cxResults } = result.exceptions;
    for (let i = 0; i < cxResults.length; i += 1) {
      cxResultsData.push({
        app: cxResults[i].app.toString(),
        queryName: cxResults[i].cxQueryName.toString(),
        file: cxResults[i].file.toString(),
        line: cxResults[i].line.toString(),
        column: cxResults[i].column.toString(),
        approvedBy: cxResults[i].approvedBy.toString(),
        justification: cxResults[i].justification.toString(),
        expiresAt: expirationDate(cxResults[i].expiresYyyyMmDd),
      });
    }
  }
  return { generics: genericsData, cxResults: cxResultsData };
}

type RegexXmlPattern = Pick<RegexTemplate, 'pattern' | 'description' | 'approvedBy'>;

function parseRegexXmlSection(name: string, values: RegexXmlPattern[]): RegexTemplate[] {
  return values.map((value) => {
    // Check that the regex pattern is valid
    try {
      // eslint-disable-next-line no-new
      new RegExp(value.pattern);
    } catch (err) {
      throw new Error(`Regex XML contains invalid pattern /${value.pattern}/: ${err.message}`);
    }

    return {
      type: name,
      pattern: value.pattern.toString(),
      description: value.description.toString(),
      approvedBy: value.approvedBy.toString(),
    };
  });
}

export async function parseRegexXml(xmlData: string): Promise<RegexTemplate[]> {
  const result = await xml2js.parseStringPromise(xmlData);
  const sections = Object.entries(result.regex).map((section) =>
    parseRegexXmlSection(section[0], section[1] as RegexXmlPattern[])
  );
  const output: RegexTemplate[] = [];
  return output.concat(...sections);
}

export async function parseMetadataXml(xmlData: string): Promise<MetadataType[]> {
  const result = await xml2js.parseStringPromise(xmlData);
  const { types } = result.metadata;
  const sfdcMetadata = [];
  for (let i = 0; i < types.length; i += 1) {
    sfdcMetadata.push({
      name: types[i].name.toString(),
      directoryName: types[i].dirName.toString(),
      suffix: types[i].suffix.toString(),
      hasMetaFile: checkBooleanValue(types[i].hasMetaFile),
      inFolder: checkBooleanValue(types[i].inFolder),
      children: validateEmptyInput(types[i].children),
    });
  }
  return sfdcMetadata;
}

export async function parsePermissionsXml(xmlData: string): Promise<Permission[]> {
  const result = await xml2js.parseStringPromise(xmlData);
  const { permissions } = result.guidance;
  const permissionsData = [];
  for (let i = 0; i < permissions.length; i += 1) {
    permissionsData.push({
      name: permissions[i].name.toString(),
      apiName: permissions[i].apiName.toString(),
      description: permissions[i].description.toString(),
      rating: validateEmptyInput(permissions[i].rating),
      notes: validateEmptyInput(permissions[i].guidanceNotes),
    });
  }
  return permissionsData;
}

async function loadExceptions(client: ForceDxServicesClient, dataDir: string): Promise<void> {
  const exceptionsXmlPath = path.join(dataDir, 'Exceptions.xml');
  const exceptionsXml = await fs.readFile(exceptionsXmlPath, { encoding: 'utf8' });
  const exceptions = await parseExceptionsXml(exceptionsXml);
  for (let i = 0; i < exceptions.generics.length; i += 1) {
    const exception = exceptions.generics[i];
    // eslint-disable-next-line no-await-in-loop
    await client.addGenericException(exception);
    logger.info(`Loaded exception: ${exception.name}`);
  }
  for (let i = 0; i < exceptions.cxResults.length; i += 1) {
    const exception = exceptions.cxResults[i];
    // eslint-disable-next-line no-await-in-loop
    await client.addCheckmarxException(exception);
    logger.info(`Loaded Checkmarx exception: ${exception.queryName}`);
  }
}

async function loadRegex(client: ForceDxServicesClient, dataDir: string): Promise<void> {
  const regexXmlPath = path.join(dataDir, 'Regex.xml');
  const regexXml = await fs.readFile(regexXmlPath, { encoding: 'utf8' });
  const regexTemplates = await parseRegexXml(regexXml);
  for (let i = 0; i < regexTemplates.length; i += 1) {
    const template = regexTemplates[i];
    // eslint-disable-next-line no-await-in-loop
    await client.addRegexTemplate(template);
    logger.info(`Loaded regex template: ${template.type} ${template.pattern}`);
  }
}

async function loadMetadata(client: ForceDxServicesClient, dataDir: string): Promise<void> {
  const sfdcMetadataXmlPath = path.join(dataDir, 'SFDCMetadata.xml');
  const metadataXml = await fs.readFile(sfdcMetadataXmlPath, { encoding: 'utf-8' });
  const metadataTypes = await parseMetadataXml(metadataXml);
  for (let i = 0; i < metadataTypes.length; i += 1) {
    const metadataType = metadataTypes[i];
    // eslint-disable-next-line no-await-in-loop
    await client.addMetadataType(metadataType);
    logger.info(`Loaded metadata type: ${metadataType.name}`);
  }
}

async function loadPermissions(client: ForceDxServicesClient, dataDir: string): Promise<void> {
  const permissionsXmlPath = path.join(dataDir, 'PermissionGuidance.xml');
  const permissionsXml = await fs.readFile(permissionsXmlPath, { encoding: 'utf-8' });
  const permissions = await parsePermissionsXml(permissionsXml);
  for (let i = 0; i < permissions.length; i += 1) {
    const permission = permissions[i];
    // eslint-disable-next-line no-await-in-loop
    await client.addPermission(permission);
    logger.info(`Loaded permission: ${permission.name}`);
  }
}

interface Config {
  command: string;
  dataDir: string;
  backend: ForceDxServicesClientOptions;
}

function requiredEnvVar(name: string, defaultValue: string | undefined = undefined): string {
  const value = process.env[name] || defaultValue;
  if (!value) {
    throw new Error(`Environment variable ${name} must be set`);
  }
  return value;
}

function getConfig(): Config {
  if (process.argv.length !== 4) {
    logger.error('usage: npx ts-node src/scripts/xml-loader COMMAND DATA_DIRECTORY');
    process.exit(1);
  }
  return {
    command: process.argv[2],
    dataDir: process.argv[3],
    backend: {
      url: requiredEnvVar('FORCEDX_SERVICES_BASE_URL'),
      token: requiredEnvVar('FORCEDX_SERVICES_TOKEN'),
      // clientId: requiredEnvVar('FORCEDX_SERVICES_CLIENT_ID'),
      // clientSecret: requiredEnvVar('FORCEDX_SERVICES_CLIENT_SECRET'),
      // scope: requiredEnvVar('FORCEDX_SERVICES_SCOPE'),
      // azureAdTenantId: requiredEnvVar('AZURE_AD_TENANT'),
    },
  };
}

export async function main() {
  const config = getConfig();
  const client = new ForceDxServicesClient(config.backend);

  switch (config.command) {
    case 'all':
      await loadExceptions(client, config.dataDir);
      await loadRegex(client, config.dataDir);
      await loadMetadata(client, config.dataDir);
      await loadPermissions(client, config.dataDir);
      break;
    case 'exceptions':
      await loadExceptions(client, config.dataDir);
      break;
    case 'regex':
      await loadRegex(client, config.dataDir);
      break;
    case 'metadata':
      await loadMetadata(client, config.dataDir);
      break;
    case 'permissions':
      await loadPermissions(client, config.dataDir);
      break;
    default:
      logger.error(`Invalid command "${config.command}".`);
      logger.error(`Options are: all, exceptions, regex, metadata, and permissions.`);
      process.exit(1);
  }
}

// if (process.argv[1] === fileURLToPath(import.meta.url)) {
if (require.main === module) {
  main().catch((err) => {
    const message = err.stack || err.message || err;
    logger.error(message);
    process.exit(1);
  });
}
