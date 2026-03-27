import Ajv, { DefinedError } from 'ajv';
import addFormats from 'ajv-formats';
import { Static, Type } from '@sinclair/typebox';

import { azureAdConfigSchema } from './azureAdAuth';
import { microsoftGraphConfigSchema } from './microsoftgraph';
import { yammerConfigSchema } from './yammer/yammer';

export enum NodeEnv {
  production = 'production',
  development = 'development',
}

export enum AwsEnv {
  local = 'local',
  dev = 'dev',
  qa = 'qa',
  prod = 'prod',
}

const environmentConfigSchema = Type.Object({
  node: Type.Enum(NodeEnv, { default: NodeEnv.production }),
  aws: Type.Enum(AwsEnv, { default: AwsEnv.local }),
  port: Type.Integer({
    minimum: 1,
    maximum: 65535,
    default: 3000,
  }),
  domainName: Type.String({
    minLength: 3,
    default: 'localhost:3000',
  }),
});

export type EnvironmentConfig = Static<typeof environmentConfigSchema>;

export const serviceNowConfigSchema = Type.Object({
  baseUrl: Type.String({
    default: 'https://lillyqa.service-now.com',
  }),
  username: Type.String(),
  password: Type.String(),
  clientId: Type.String(),
  clientSecret: Type.String(),
  timeout: Type.Integer({
    minimum: 0,
    default: 30000,
  }),
  catalogItemId: Type.String(),
});

export type ServiceNowConfig = Static<typeof serviceNowConfigSchema>;

export const slackConfigSchema = Type.Object({
  appId: Type.String(),
  clientId: Type.String(),
  clientSecret: Type.String(),
  signingSecret: Type.String(),
  botToken: Type.String(),
});

export type SlackConfig = Static<typeof slackConfigSchema>;

const databaseConfigSchema = Type.Object({
  url: Type.String({
    minLength: 1,
  }),
});

export type DatabaseConfig = Static<typeof databaseConfigSchema>;

export enum LogLevel {
  fatal = 'fatal',
  error = 'error',
  warn = 'warn',
  info = 'info',
  debug = 'debug',
  trace = 'trace',
  silent = 'silent',
}

const logConfigSchema = Type.Object({
  level: Type.Enum(LogLevel, { default: LogLevel.info }),
});

export type LogConfig = Static<typeof logConfigSchema>;

const redisConfigSchema = Type.Object({
  url: Type.String({
    minLength: 1,
    default: 'redis://localhost:6379',
  }),
});

export const configSchema = Type.Object({
  environment: environmentConfigSchema,
  azureAd: azureAdConfigSchema,
  microsoftGraph: microsoftGraphConfigSchema,
  database: databaseConfigSchema,
  log: logConfigSchema,
  redis: redisConfigSchema,
  serviceNow: serviceNowConfigSchema,
  slack: slackConfigSchema,
  yammer: yammerConfigSchema,
});

export type Config = Static<typeof configSchema>;

type ConfigMapping = {
  [name: string]: string | undefined | ConfigMapping;
};

function loadFromEnvironmentVariables(
  mapping: ConfigMapping,
  envVars: ConfigMapping = process.env
): ConfigMapping {
  const envVarConfig: ConfigMapping = {};
  Object.entries(mapping).forEach(([name, value]) => {
    if (typeof value === 'string') {
      envVarConfig[name] = envVars[value];
    } else if (value) {
      envVarConfig[name] = loadFromEnvironmentVariables(value, envVars);
    }
  });
  return envVarConfig;
}

function lookupInMapping(mapping: ConfigMapping, path: string[]): string | undefined {
  let value: string | undefined | ConfigMapping = mapping;
  for (const key of path) {
    if (typeof value === 'undefined' || typeof value === 'string') {
      return undefined;
    }
    value = value[key];
  }
  if (typeof value !== 'string') {
    return undefined;
  }
  return value;
}

const environmentVariableMapping: ConfigMapping = {
  environment: {
    node: 'NODE_ENV',
    aws: 'AWS_ENV',
    port: 'PORT',
    domainName: 'DOMAIN_NAME',
  },
  azureAd: {
    tenant: 'AZURE_AD_TENANT',
    scopes: 'AZURE_AD_SCOPES',
    clientId: 'AZURE_AD_CLIENT_ID',
    clientSecret: 'AZURE_AD_CLIENT_SECRET',
  },
  microsoftGraph: {
    tenant: 'MICROSOFT_GRAPH_TENANT',
    scopes: 'MICROSOFT_GRAPH_SCOPES',
    clientId: 'MICROSOFT_GRAPH_CLIENT_ID',
    clientSecret: 'MICROSOFT_GRAPH_CLIENT_SECRET',
    baseURL: 'MICROSOFT_GRAPH_BASE_URL',
  },
  database: {
    url: 'DATABASE_URL',
  },
  log: {
    level: 'LOG_LEVEL',
  },
  redis: {
    url: 'REDIS_URL',
  },
  serviceNow: {
    baseUrl: 'SERVICENOW_BASE_URL',
    username: 'SERVICENOW_USERNAME',
    password: 'SERVICENOW_PASSWORD',
    clientId: 'SERVICENOW_CLIENT_ID',
    clientSecret: 'SERVICENOW_CLIENT_SECRET',
    timeout: 'SERVICENOW_TIMEOUT',
    catalogItemId: 'SERVICENOW_EDAT_CONSULTING_REQUEST_ITEM_ID',
  },
  slack: {
    appId: 'SLACK_APP_ID',
    clientId: 'SLACK_CLIENT_ID',
    clientSecret: 'SLACK_CLIENT_SECRET',
    signingSecret: 'SLACK_SIGNING_SECRET',
    botToken: 'SLACK_BOT_TOKEN',
  },
  yammer: {
    baseURL: 'YAMMER_BASE_URL',
    accessToken: 'YAMMER_ACCESS_TOKEN',
    timeout: 'YAMMER_TIMEOUT',
    clientId: 'YAMMER_CLIENT_ID',
    clientSecret: 'YAMMER_CLIENT_SECRET',
  },
};

const ajv = addFormats(
  new Ajv({
    allErrors: true,
    coerceTypes: true,
    useDefaults: true,
  }),
  [
    'date-time',
    'time',
    'date',
    'email',
    'hostname',
    'ipv4',
    'ipv6',
    'uri',
    'uri-reference',
    'uuid',
    'uri-template',
    'json-pointer',
    'relative-json-pointer',
    'regex',
  ]
)
  .addKeyword('kind')
  .addKeyword('modifier');

export function loadConfig(): { config: Config; errors: string[] } {
  const configData = loadFromEnvironmentVariables(environmentVariableMapping);
  const errors: string[] = [];

  const validateConfig = ajv.compile(configSchema);

  const valid = validateConfig(configData);
  if (!valid) {
    const validationErrors = validateConfig.errors as DefinedError[];
    validationErrors.forEach((err) => {
      const path = err.instancePath.split('/').slice(1);
      let { message } = err;
      if (err.keyword === 'required') {
        path.push(err.params.missingProperty);
        message = 'is required';
      }
      const envVar = lookupInMapping(environmentVariableMapping, path);
      errors.push(`Invalid config variable: "${path.join('.')}" (${envVar}) ${message}`);
    });
  }

  return {
    config: configData as unknown as Config,
    errors,
  };
}
